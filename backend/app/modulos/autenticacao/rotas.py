from typing import Annotated, Any
from uuid import UUID

from fastapi import APIRouter, Depends, Request, Response
from sqlalchemy.orm import Session
from webauthn import base64url_to_bytes
from webauthn.helpers import bytes_to_base64url, options_to_json_dict

from app.core.banco import SessaoBanco
from app.core.seguranca import (
    CHAVE_DESAFIO_LOGIN,
    CHAVE_DESAFIO_REGISTRO,
    CHAVE_LOGIN_IDENTIDADE,
    PapelSessao,
    UsuarioSessao,
    encerrar_sessao,
    exigir_papel,
    iniciar_sessao_representante,
    obter_cadastro_em_andamento,
)
from app.modulos.autenticacao import servico
from app.modulos.autenticacao.esquemas import (
    CodigoTotpEntrada,
    CredencialEntrada,
    LoginOpcoesEntrada,
    LoginOpcoesSaida,
    LoginTotpEntrada,
    LoginTotpSaida,
    SessaoSaida,
    TotpRegistroSaida,
)
from app.modulos.autenticacao.modelos import Representante
from app.modulos.identidade import servico as identidade_servico

router = APIRouter(prefix="/autenticacao", tags=["autenticacao"])

CadastroDesteNavegador = Annotated[UUID, Depends(obter_cadastro_em_andamento)]
RepresentanteLogado = Annotated[
    UsuarioSessao, Depends(exigir_papel(PapelSessao.representante))
]


def descrever_sessao(sessao: Session, identidade_id: UUID) -> SessaoSaida:
    identidade = identidade_servico.obter_cadastro(sessao, identidade_id)
    return SessaoSaida(
        identidade_id=identidade.id,
        cnpj=identidade.cnpj,
        razao_social=identidade.razao_social,
    )


def abrir_sessao(
    request: Request, sessao: Session, representante: Representante
) -> SessaoSaida:
    iniciar_sessao_representante(request, representante.id, representante.identidade_id)
    return descrever_sessao(sessao, representante.identidade_id)


@router.post("/passkey/registro/opcoes")
def gerar_opcoes_registro_passkey(
    request: Request, sessao: SessaoBanco, cadastro_id: CadastroDesteNavegador
) -> dict[str, Any]:
    identidade = identidade_servico.obter_identidade_em_verificacao(
        sessao, cadastro_id, cadastro_id
    )
    opcoes = servico.gerar_opcoes_registro_passkey(
        sessao, identidade.id, identidade.cnpj, identidade.razao_social
    )
    request.session[CHAVE_DESAFIO_REGISTRO] = bytes_to_base64url(opcoes.challenge)
    return options_to_json_dict(opcoes)


@router.post("/passkey/registro", response_model=SessaoSaida)
def registrar_passkey(
    dados: CredencialEntrada,
    request: Request,
    sessao: SessaoBanco,
    cadastro_id: CadastroDesteNavegador,
) -> SessaoSaida:
    desafio = request.session.pop(CHAVE_DESAFIO_REGISTRO, None)
    identidade = identidade_servico.obter_identidade_em_verificacao(
        sessao, cadastro_id, cadastro_id
    )
    if desafio is None:
        raise servico.RegistroNaoIniciado()
    representante = servico.registrar_passkey(
        sessao, identidade.id, dados.credencial, base64url_to_bytes(desafio)
    )
    return abrir_sessao(request, sessao, representante)


@router.post("/totp/registro", response_model=TotpRegistroSaida)
def iniciar_registro_totp(
    sessao: SessaoBanco, cadastro_id: CadastroDesteNavegador
) -> TotpRegistroSaida:
    identidade = identidade_servico.obter_identidade_em_verificacao(
        sessao, cadastro_id, cadastro_id
    )
    segredo, uri = servico.iniciar_registro_totp(sessao, identidade.id, identidade.cnpj)
    return TotpRegistroSaida(segredo=segredo, uri=uri)


@router.post("/totp/registro/confirmacao", response_model=SessaoSaida)
def confirmar_registro_totp(
    dados: CodigoTotpEntrada,
    request: Request,
    sessao: SessaoBanco,
    cadastro_id: CadastroDesteNavegador,
) -> SessaoSaida:
    identidade = identidade_servico.obter_identidade_em_verificacao(
        sessao, cadastro_id, cadastro_id
    )
    representante = servico.confirmar_registro_totp(sessao, identidade.id, dados.codigo)
    return abrir_sessao(request, sessao, representante)


@router.post("/login/opcoes", response_model=LoginOpcoesSaida)
def gerar_opcoes_login(
    dados: LoginOpcoesEntrada, request: Request, sessao: SessaoBanco
) -> LoginOpcoesSaida:
    identidade = identidade_servico.buscar_identidade_por_cnpj(sessao, dados.cnpj)
    fator = (
        servico.fator_do_representante(sessao, identidade.id) if identidade else None
    )
    if identidade is None or fator is None:
        raise servico.AcessoNaoEncontrado()
    request.session.pop(CHAVE_DESAFIO_LOGIN, None)
    request.session[CHAVE_LOGIN_IDENTIDADE] = str(identidade.id)
    if fator == "totp":
        return LoginOpcoesSaida(fator="totp", opcoes_passkey=None)
    opcoes = servico.gerar_opcoes_login_passkey(sessao, identidade.id)
    request.session[CHAVE_DESAFIO_LOGIN] = bytes_to_base64url(opcoes.challenge)
    return LoginOpcoesSaida(
        fator="passkey", opcoes_passkey=options_to_json_dict(opcoes)
    )


@router.post("/login/passkey", response_model=SessaoSaida)
def entrar_com_passkey(
    dados: CredencialEntrada, request: Request, sessao: SessaoBanco
) -> SessaoSaida:
    identidade_id = request.session.pop(CHAVE_LOGIN_IDENTIDADE, None)
    desafio = request.session.pop(CHAVE_DESAFIO_LOGIN, None)
    if identidade_id is None or desafio is None:
        raise servico.LoginNaoIniciado()
    representante = servico.entrar_com_passkey(
        sessao, UUID(identidade_id), dados.credencial, base64url_to_bytes(desafio)
    )
    return abrir_sessao(request, sessao, representante)


@router.post("/login/totp", response_model=LoginTotpSaida)
def entrar_com_totp(
    dados: LoginTotpEntrada, request: Request, sessao: SessaoBanco
) -> LoginTotpSaida:
    identidade = identidade_servico.buscar_identidade_por_cnpj(sessao, dados.cnpj)
    resultado = servico.entrar_com_totp(
        sessao, identidade.id if identidade else None, dados.codigo
    )
    if resultado.representante is None:
        return LoginTotpSaida(
            autenticado=False,
            motivo=resultado.motivo,
            bloqueado_ate=resultado.bloqueado_ate,
            sessao=None,
        )
    return LoginTotpSaida(
        autenticado=True,
        motivo=None,
        sessao=abrir_sessao(request, sessao, resultado.representante),
    )


@router.get("/sessao", response_model=SessaoSaida)
def obter_sessao_representante(
    sessao: SessaoBanco, usuario: RepresentanteLogado
) -> SessaoSaida:
    representante = servico.obter_representante_da_sessao(sessao, usuario.usuario_id)
    return descrever_sessao(sessao, representante.identidade_id)


@router.post("/sessao/encerrar", status_code=204)
def encerrar(request: Request) -> Response:
    encerrar_sessao(request)
    return Response(status_code=204)
