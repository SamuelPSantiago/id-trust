import hashlib
import hmac
from dataclasses import dataclass
from datetime import UTC, datetime, timedelta
from typing import Any, Literal
from uuid import UUID

import pyotp
from pwdlib import PasswordHash
from sqlalchemy import select
from sqlalchemy.orm import Session
from webauthn import (
    base64url_to_bytes,
    generate_authentication_options,
    generate_registration_options,
    verify_authentication_response,
    verify_registration_response,
)
from webauthn.helpers.exceptions import WebAuthnException
from webauthn.helpers.structs import (
    AuthenticatorSelectionCriteria,
    PublicKeyCredentialCreationOptions,
    PublicKeyCredentialDescriptor,
    PublicKeyCredentialRequestOptions,
    ResidentKeyRequirement,
    UserVerificationRequirement,
)

from app.core.config import obter_configuracao
from app.core.erros import ErroDominio, NaoAutenticado, NaoEncontrado
from app.modulos.autenticacao.modelos import (
    AcaoSensivel,
    CredencialPasskey,
    Elevacao,
    FatorAutenticacao,
    Representante,
    UsuarioPagador,
)
from app.modulos.trilha import servico as trilha
from app.modulos.vinculo import servico as vinculo
from app.modulos.vinculo.modelos import Pagador

HASH_SENHA = PasswordHash.recommended()
TOTP_MAX_FALHAS = 5
TOTP_BLOQUEIO = timedelta(minutes=15)
TOTP_PERIODO_SEGUNDOS = 30
FONTE_AUTENTICACAO = "Id Trust: autenticação do representante"

Fator = Literal["passkey", "totp"]


class FatorJaRegistrado(ErroDominio):
    status_http = 409
    codigo = "fator_ja_registrado"

    def __init__(self) -> None:
        super().__init__("O acesso desta identidade já está protegido por um fator.")


class RegistroNaoIniciado(ErroDominio):
    status_http = 409
    codigo = "registro_nao_iniciado"

    def __init__(self) -> None:
        super().__init__("Comece de novo o registro da passkey.")


class PasskeyInvalida(ErroDominio):
    status_http = 400
    codigo = "passkey_invalida"

    def __init__(self) -> None:
        super().__init__("Não foi possível validar a passkey. Tente de novo.")


class CodigoTotpInvalido(ErroDominio):
    status_http = 400
    codigo = "codigo_totp_invalido"

    def __init__(self) -> None:
        super().__init__("Código inválido. Confira o código no app autenticador.")


class TotpNaoIniciado(ErroDominio):
    status_http = 409
    codigo = "totp_nao_iniciado"

    def __init__(self) -> None:
        super().__init__("Comece de novo a configuração do app autenticador.")


class AcessoNaoEncontrado(ErroDominio):
    status_http = 404
    codigo = "acesso_nao_encontrado"

    def __init__(self) -> None:
        super().__init__("Não há acesso protegido para este CNPJ.")


class LoginNaoIniciado(ErroDominio):
    status_http = 409
    codigo = "login_nao_iniciado"

    def __init__(self) -> None:
        super().__init__("Informe o CNPJ de novo para entrar.")


class PasskeyRecusada(ErroDominio):
    status_http = 401
    codigo = "passkey_recusada"

    def __init__(self) -> None:
        super().__init__("A passkey não foi aceita para esta identidade.")


class ReautenticacaoNecessaria(ErroDominio):
    status_http = 403
    codigo = "reautenticacao_necessaria"

    def __init__(self) -> None:
        super().__init__("Confirme que é você antes de continuar.")


class ElevacaoNaoIniciada(ErroDominio):
    status_http = 409
    codigo = "elevacao_nao_iniciada"

    def __init__(self) -> None:
        super().__init__("Comece a confirmação de novo.")


class FatorDiferente(ErroDominio):
    status_http = 409
    codigo = "fator_diferente"

    def __init__(self) -> None:
        super().__init__("Use o fator de acesso registrado para esta identidade.")


MotivoTotpRecusado = Literal["codigo_invalido", "bloqueado"]


@dataclass(frozen=True)
class ResultadoLoginTotp:
    representante: Representante | None
    motivo: MotivoTotpRecusado | None
    bloqueado_ate: datetime | None = None


@dataclass(frozen=True)
class ResultadoElevacaoTotp:
    elevacao: Elevacao | None
    motivo: MotivoTotpRecusado | None


def criar_representante(
    sessao: Session, identidade_id: UUID, nome: str, cpf: str, email: str
) -> Representante:
    representante = Representante(
        identidade_id=identidade_id, nome=nome, cpf_cifrado=cpf, email=email
    )
    sessao.add(representante)
    sessao.flush()
    return representante


def obter_representante_da_identidade(
    sessao: Session, identidade_id: UUID, *, travar: bool = False
) -> Representante:
    consulta = select(Representante).where(Representante.identidade_id == identidade_id)
    if travar:
        consulta = consulta.with_for_update().execution_options(populate_existing=True)
    representante = sessao.scalar(consulta)
    if representante is None:
        raise NaoEncontrado("Representante não encontrado.")
    return representante


def obter_representante_da_sessao(
    sessao: Session, representante_id: UUID, *, travar: bool = False
) -> Representante:
    representante = sessao.get(
        Representante,
        representante_id,
        with_for_update=travar,
        populate_existing=travar,
    )
    if representante is None:
        raise NaoAutenticado("Sessão ausente ou expirada.")
    return representante


def buscar_credencial(
    sessao: Session, representante_id: UUID
) -> CredencialPasskey | None:
    return sessao.scalar(
        select(CredencialPasskey).where(
            CredencialPasskey.representante_id == representante_id
        )
    )


def fator_de(sessao: Session, representante: Representante) -> Fator | None:
    if buscar_credencial(sessao, representante.id) is not None:
        return "passkey"
    if representante.totp_confirmado_em is not None:
        return "totp"
    return None


def fator_do_representante(sessao: Session, identidade_id: UUID) -> Fator | None:
    return fator_de(sessao, obter_representante_da_identidade(sessao, identidade_id))


def tem_fator(sessao: Session, identidade_id: UUID) -> bool:
    return fator_do_representante(sessao, identidade_id) is not None


def registrar_fator(
    sessao: Session, representante: Representante, fator: Fator
) -> None:
    trilha.registrar_evento(
        sessao,
        representante.identidade_id,
        tipo="fator_registrado",
        fonte=FONTE_AUTENTICACAO,
        resultado=fator,
        ator="representante",
        dados={"fator": fator},
    )


def gerar_opcoes_registro_passkey(
    sessao: Session, identidade_id: UUID, cnpj: str, razao_social: str
) -> PublicKeyCredentialCreationOptions:
    representante = obter_representante_da_identidade(sessao, identidade_id)
    if fator_de(sessao, representante) is not None:
        raise FatorJaRegistrado()
    config = obter_configuracao()
    return generate_registration_options(
        rp_id=config.webauthn_rp_id,
        rp_name=config.webauthn_rp_name,
        user_id=representante.id.bytes,
        user_name=cnpj,
        user_display_name=razao_social,
        authenticator_selection=AuthenticatorSelectionCriteria(
            resident_key=ResidentKeyRequirement.PREFERRED,
            user_verification=UserVerificationRequirement.REQUIRED,
        ),
    )


def registrar_passkey(
    sessao: Session, identidade_id: UUID, credencial: dict[str, Any], desafio: bytes
) -> Representante:
    representante = obter_representante_da_identidade(
        sessao, identidade_id, travar=True
    )
    if fator_de(sessao, representante) is not None:
        raise FatorJaRegistrado()
    config = obter_configuracao()
    try:
        verificada = verify_registration_response(
            credential=credencial,
            expected_challenge=desafio,
            expected_origin=config.webauthn_origin,
            expected_rp_id=config.webauthn_rp_id,
            require_user_verification=True,
        )
    except WebAuthnException as erro:
        raise PasskeyInvalida() from erro
    sessao.add(
        CredencialPasskey(
            representante_id=representante.id,
            credential_id=verificada.credential_id,
            chave_publica=verificada.credential_public_key,
            sign_count=verificada.sign_count,
        )
    )
    # Um TOTP iniciado e não confirmado deixa de valer: o fator é a passkey.
    representante.totp_segredo_cifrado = None
    sessao.flush()
    registrar_fator(sessao, representante, "passkey")
    return representante


def iniciar_registro_totp(
    sessao: Session, identidade_id: UUID, cnpj: str
) -> tuple[str, str]:
    representante = obter_representante_da_identidade(
        sessao, identidade_id, travar=True
    )
    if fator_de(sessao, representante) is not None:
        raise FatorJaRegistrado()
    segredo = pyotp.random_base32()
    representante.totp_segredo_cifrado = segredo
    representante.totp_confirmado_em = None
    sessao.flush()
    uri = pyotp.TOTP(segredo).provisioning_uri(
        name=cnpj, issuer_name=obter_configuracao().webauthn_rp_name
    )
    return segredo, uri


def verificar_codigo_totp(
    segredo: str, codigo: str, ultimo_passo: int | None
) -> int | None:
    """Aceita o passo anterior, o atual e o próximo (30 s de relógio) e nunca
    um passo já usado, para o mesmo código não servir duas vezes."""
    totp = pyotp.TOTP(segredo)
    passo_atual = int(datetime.now(UTC).timestamp()) // TOTP_PERIODO_SEGUNDOS
    for passo in (passo_atual - 1, passo_atual, passo_atual + 1):
        if ultimo_passo is not None and passo <= ultimo_passo:
            continue
        if hmac.compare_digest(totp.generate_otp(passo), codigo):
            return passo
    return None


def confirmar_registro_totp(
    sessao: Session, identidade_id: UUID, codigo: str
) -> Representante:
    representante = obter_representante_da_identidade(
        sessao, identidade_id, travar=True
    )
    if fator_de(sessao, representante) is not None:
        raise FatorJaRegistrado()
    segredo = representante.totp_segredo_cifrado
    if segredo is None:
        raise TotpNaoIniciado()
    passo = verificar_codigo_totp(segredo, codigo, representante.totp_ultimo_passo)
    if passo is None:
        raise CodigoTotpInvalido()
    representante.totp_confirmado_em = datetime.now(UTC)
    representante.totp_ultimo_passo = passo
    sessao.flush()
    registrar_fator(sessao, representante, "totp")
    return representante


def gerar_opcoes_login_passkey(
    sessao: Session, identidade_id: UUID
) -> PublicKeyCredentialRequestOptions:
    representante = obter_representante_da_identidade(sessao, identidade_id)
    credencial = buscar_credencial(sessao, representante.id)
    if credencial is None:
        raise AcessoNaoEncontrado()
    return generate_authentication_options(
        rp_id=obter_configuracao().webauthn_rp_id,
        allow_credentials=[PublicKeyCredentialDescriptor(id=credencial.credential_id)],
        user_verification=UserVerificationRequirement.REQUIRED,
    )


def conferir_asercao_passkey(
    sessao: Session,
    representante: Representante,
    credencial: dict[str, Any],
    desafio: bytes,
) -> None:
    registrada = buscar_credencial(sessao, representante.id)
    raw_id = credencial.get("rawId")
    if registrada is None or not isinstance(raw_id, str):
        raise PasskeyRecusada()
    try:
        credential_id = base64url_to_bytes(raw_id)
    except ValueError as erro:
        raise PasskeyRecusada() from erro
    if not hmac.compare_digest(credential_id, registrada.credential_id):
        raise PasskeyRecusada()
    config = obter_configuracao()
    try:
        verificada = verify_authentication_response(
            credential=credencial,
            expected_challenge=desafio,
            expected_rp_id=config.webauthn_rp_id,
            expected_origin=config.webauthn_origin,
            credential_public_key=registrada.chave_publica,
            credential_current_sign_count=registrada.sign_count,
            require_user_verification=True,
        )
    except WebAuthnException as erro:
        raise PasskeyRecusada() from erro
    registrada.sign_count = verificada.new_sign_count
    sessao.flush()


def entrar_com_passkey(
    sessao: Session, identidade_id: UUID, credencial: dict[str, Any], desafio: bytes
) -> Representante:
    representante = obter_representante_da_identidade(
        sessao, identidade_id, travar=True
    )
    conferir_asercao_passkey(sessao, representante, credencial, desafio)
    return representante


def conferir_totp(
    sessao: Session, representante: Representante, codigo: str
) -> Literal["aceito", "codigo_invalido", "bloqueado"]:
    """Espera o representante travado: login e elevação dividem os contadores de
    falha e o último passo aceito, então um código nunca serve para os dois."""
    segredo = representante.totp_segredo_cifrado
    if representante.totp_confirmado_em is None or segredo is None:
        return "codigo_invalido"
    agora = datetime.now(UTC)
    if (
        representante.totp_bloqueado_ate is not None
        and representante.totp_bloqueado_ate > agora
    ):
        return "bloqueado"
    passo = verificar_codigo_totp(segredo, codigo, representante.totp_ultimo_passo)
    if passo is not None:
        representante.totp_ultimo_passo = passo
        representante.totp_falhas = 0
        representante.totp_bloqueado_ate = None
        sessao.flush()
        return "aceito"
    representante.totp_falhas += 1
    if representante.totp_falhas >= TOTP_MAX_FALHAS:
        representante.totp_bloqueado_ate = agora + TOTP_BLOQUEIO
        representante.totp_falhas = 0
        sessao.flush()
        return "bloqueado"
    sessao.flush()
    return "codigo_invalido"


def entrar_com_totp(
    sessao: Session, identidade_id: UUID | None, codigo: str
) -> ResultadoLoginTotp:
    """Erro volta como resultado, não exceção, para a falha contada sobreviver
    ao commit."""
    if identidade_id is None:
        return ResultadoLoginTotp(None, "codigo_invalido")
    representante = obter_representante_da_identidade(
        sessao, identidade_id, travar=True
    )
    resultado = conferir_totp(sessao, representante, codigo)
    if resultado == "aceito":
        return ResultadoLoginTotp(representante, None)
    if resultado == "bloqueado":
        return ResultadoLoginTotp(None, "bloqueado", representante.totp_bloqueado_ate)
    return ResultadoLoginTotp(None, "codigo_invalido")


def gerar_opcoes_elevacao_passkey(
    sessao: Session, representante_id: UUID
) -> PublicKeyCredentialRequestOptions:
    representante = obter_representante_da_sessao(sessao, representante_id)
    if fator_de(sessao, representante) != "passkey":
        raise FatorDiferente()
    return gerar_opcoes_login_passkey(sessao, representante.identidade_id)


def criar_elevacao(
    sessao: Session,
    representante_id: UUID,
    acao: AcaoSensivel,
    fator: FatorAutenticacao,
    desafio_hash: bytes | None = None,
) -> Elevacao:
    agora = datetime.now(UTC)
    elevacao = Elevacao(
        representante_id=representante_id,
        acao=acao,
        fator=fator,
        criada_em=agora,
        expira_em=agora + timedelta(seconds=obter_configuracao().elevacao_ttl_segundos),
        desafio_hash=desafio_hash,
    )
    sessao.add(elevacao)
    sessao.flush()
    return elevacao


def elevar_com_passkey(
    sessao: Session,
    representante_id: UUID,
    acao: AcaoSensivel,
    credencial: dict[str, Any],
    desafio: bytes,
) -> Elevacao:
    representante = obter_representante_da_sessao(sessao, representante_id, travar=True)
    if fator_de(sessao, representante) != "passkey":
        raise FatorDiferente()
    desafio_hash = hashlib.sha256(desafio).digest()
    ja_usado = sessao.scalar(
        select(Elevacao.id).where(Elevacao.desafio_hash == desafio_hash)
    )
    if ja_usado is not None:
        raise ElevacaoNaoIniciada()
    conferir_asercao_passkey(sessao, representante, credencial, desafio)
    return criar_elevacao(
        sessao, representante.id, acao, FatorAutenticacao.passkey, desafio_hash
    )


def elevar_com_totp(
    sessao: Session, representante_id: UUID, acao: AcaoSensivel, codigo: str
) -> ResultadoElevacaoTotp:
    representante = obter_representante_da_sessao(sessao, representante_id, travar=True)
    if fator_de(sessao, representante) != "totp":
        raise FatorDiferente()
    resultado = conferir_totp(sessao, representante, codigo)
    if resultado != "aceito":
        return ResultadoElevacaoTotp(elevacao=None, motivo=resultado)
    elevacao = criar_elevacao(sessao, representante.id, acao, FatorAutenticacao.totp)
    return ResultadoElevacaoTotp(elevacao=elevacao, motivo=None)


def consumir_elevacao(
    sessao: Session, representante_id: UUID, acao: AcaoSensivel
) -> Elevacao:
    """Gasta a elevação válida mais recente do representante para esta ação. Sem
    nenhuma (usada, expirada ou de outra ação), a ação sensível é recusada."""
    agora = datetime.now(UTC)
    elevacao = sessao.scalar(
        select(Elevacao)
        .where(
            Elevacao.representante_id == representante_id,
            Elevacao.acao == acao,
            Elevacao.usada_em.is_(None),
            Elevacao.expira_em > agora,
        )
        .order_by(Elevacao.criada_em.desc())
        .limit(1)
        .with_for_update()
        .execution_options(populate_existing=True)
    )
    if elevacao is None:
        raise ReautenticacaoNecessaria()
    elevacao.usada_em = agora
    sessao.flush()
    return elevacao


def criar_usuario_pagador(
    sessao: Session, pagador_id: UUID, email: str, senha: str
) -> UsuarioPagador:
    usuario = UsuarioPagador(
        pagador_id=pagador_id,
        email=email.strip().lower(),
        senha_hash=HASH_SENHA.hash(senha),
    )
    sessao.add(usuario)
    sessao.flush()
    return usuario


class PagadorJaCadastrado(ErroDominio):
    status_http = 409
    codigo = "pagador_ja_cadastrado"

    def __init__(self) -> None:
        super().__init__(
            "Este CNPJ já tem cadastro de pagador. Entre com o seu e-mail."
        )


class EmailJaCadastrado(ErroDominio):
    status_http = 409
    codigo = "email_ja_cadastrado"

    def __init__(self) -> None:
        super().__init__("Este e-mail já tem acesso. Entre com ele.")


SENHA_MAX_FALHAS = 5
SENHA_BLOQUEIO = timedelta(minutes=15)
# Conferir um e-mail inexistente contra este hash iguala o tempo de resposta.
HASH_SENHA_FICTICIO = HASH_SENHA.hash("senha-ficticia-para-tempo-constante")


@dataclass(frozen=True)
class ResultadoLoginPagador:
    usuario: UsuarioPagador | None
    motivo: Literal["credenciais_invalidas", "bloqueado"] | None
    bloqueado_ate: datetime | None = None


def cadastrar_pagador(
    sessao: Session, cnpj: str, nome: str, email: str, senha: str
) -> UsuarioPagador:
    if sessao.scalar(select(Pagador.id).where(Pagador.cnpj == cnpj)) is not None:
        raise PagadorJaCadastrado()
    email = email.strip().lower()
    if sessao.scalar(select(UsuarioPagador.id).where(UsuarioPagador.email == email)):
        raise EmailJaCadastrado()
    pagador = vinculo.criar_pagador(sessao, cnpj, nome)
    return criar_usuario_pagador(sessao, pagador.id, email, senha)


def entrar_pagador(sessao: Session, email: str, senha: str) -> ResultadoLoginPagador:
    """Erro volta como resultado, não exceção, para a falha contada sobreviver
    ao commit."""
    usuario = sessao.scalar(
        select(UsuarioPagador)
        .where(UsuarioPagador.email == email.strip().lower())
        .with_for_update()
    )
    if usuario is None:
        HASH_SENHA.verify(senha, HASH_SENHA_FICTICIO)
        return ResultadoLoginPagador(None, "credenciais_invalidas")
    agora = datetime.now(UTC)
    if usuario.senha_bloqueado_ate is not None and usuario.senha_bloqueado_ate > agora:
        return ResultadoLoginPagador(None, "bloqueado", usuario.senha_bloqueado_ate)
    if HASH_SENHA.verify(senha, usuario.senha_hash):
        usuario.senha_falhas = 0
        usuario.senha_bloqueado_ate = None
        sessao.flush()
        return ResultadoLoginPagador(usuario, None)
    usuario.senha_falhas += 1
    if usuario.senha_falhas >= SENHA_MAX_FALHAS:
        usuario.senha_bloqueado_ate = agora + SENHA_BLOQUEIO
        usuario.senha_falhas = 0
        sessao.flush()
        return ResultadoLoginPagador(None, "bloqueado", usuario.senha_bloqueado_ate)
    sessao.flush()
    return ResultadoLoginPagador(None, "credenciais_invalidas")


def obter_usuario_pagador(
    sessao: Session, usuario_id: UUID
) -> tuple[UsuarioPagador, Pagador]:
    usuario = sessao.get(UsuarioPagador, usuario_id)
    if usuario is None:
        raise NaoAutenticado("Sessão ausente ou expirada.")
    pagador = sessao.get(Pagador, usuario.pagador_id)
    assert pagador is not None
    return usuario, pagador
