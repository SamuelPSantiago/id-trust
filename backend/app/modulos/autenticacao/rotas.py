from typing import Annotated, Any
from uuid import UUID

from fastapi import APIRouter, Depends, Request, Response
from sqlalchemy.orm import Session
from webauthn import base64url_to_bytes
from webauthn.helpers import bytes_to_base64url, options_to_json_dict

from app.core.banco import SessaoBanco
from app.core.erros import NaoAutenticado
from app.core.seguranca import (
    CHAVE_ACAO_ELEVACAO,
    CHAVE_DESAFIO_ELEVACAO,
    CHAVE_DESAFIO_LOGIN,
    CHAVE_DESAFIO_REGISTRO,
    CHAVE_LOGIN_IDENTIDADE,
    PapelSessao,
    UsuarioSessao,
    encerrar_sessao,
    exigir_papel,
    iniciar_sessao,
    iniciar_sessao_representante,
    obter_cadastro_em_andamento,
)
from app.modulos.autenticacao import servico
from app.modulos.autenticacao.esquemas import (
    CadastroPagadorEntrada,
    CodigoTotpEntrada,
    CredencialEntrada,
    ElevacaoOpcoesEntrada,
    ElevacaoSaida,
    ElevacaoTotpEntrada,
    ElevacaoTotpSaida,
    LoginOpcoesEntrada,
    LoginOpcoesSaida,
    LoginPagadorEntrada,
    LoginPagadorSaida,
    LoginTotpEntrada,
    LoginTotpSaida,
    SessaoPagadorSaida,
    SessaoSaida,
    TotpRegistroSaida,
)
from app.modulos.autenticacao.modelos import (
    AcaoSensivel,
    Representante,
    UsuarioPagador,
)
from app.modulos.identidade import servico as identidade_servico

router = APIRouter(prefix="/autenticacao", tags=["autenticacao"])

CadastroDesteNavegador = Annotated[UUID, Depends(obter_cadastro_em_andamento)]
RepresentanteLogado = Annotated[
    UsuarioSessao, Depends(exigir_papel(PapelSessao.representante))
]
UsuarioPagadorLogado = Annotated[
    UsuarioSessao, Depends(exigir_papel(PapelSessao.usuario_pagador))
]


def descrever_sessao(sessao: Session, identidade_id: UUID) -> SessaoSaida:
    identidade = identidade_servico.obter_cadastro(sessao, identidade_id)
    fator = servico.fator_do_representante(sessao, identidade_id)
    # A sessão só abre depois de um fator registrado; sem ele, não há acesso.
    if fator is None:
        raise NaoAutenticado("Sessão ausente ou expirada.")
    return SessaoSaida(
        identidade_id=identidade.id,
        cnpj=identidade.cnpj,
        razao_social=identidade.razao_social,
        fator=fator,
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


@router.post("/elevacao/passkey/opcoes")
def gerar_opcoes_elevacao_passkey(
    dados: ElevacaoOpcoesEntrada,
    request: Request,
    sessao: SessaoBanco,
    usuario: RepresentanteLogado,
) -> dict[str, Any]:
    opcoes = servico.gerar_opcoes_elevacao_passkey(sessao, usuario.usuario_id)
    request.session[CHAVE_DESAFIO_ELEVACAO] = bytes_to_base64url(opcoes.challenge)
    request.session[CHAVE_ACAO_ELEVACAO] = dados.acao.value
    return options_to_json_dict(opcoes)


@router.post("/elevacao/passkey", response_model=ElevacaoSaida, status_code=201)
def elevar_com_passkey(
    dados: CredencialEntrada,
    request: Request,
    sessao: SessaoBanco,
    usuario: RepresentanteLogado,
) -> ElevacaoSaida:
    desafio = request.session.pop(CHAVE_DESAFIO_ELEVACAO, None)
    acao = request.session.pop(CHAVE_ACAO_ELEVACAO, None)
    if desafio is None or acao is None:
        raise servico.ElevacaoNaoIniciada()
    elevacao = servico.elevar_com_passkey(
        sessao,
        usuario.usuario_id,
        AcaoSensivel(acao),
        dados.credencial,
        base64url_to_bytes(desafio),
    )
    return ElevacaoSaida.model_validate(elevacao)


@router.post("/elevacao/totp", response_model=ElevacaoTotpSaida)
def elevar_com_totp(
    dados: ElevacaoTotpEntrada, sessao: SessaoBanco, usuario: RepresentanteLogado
) -> ElevacaoTotpSaida:
    resultado = servico.elevar_com_totp(
        sessao, usuario.usuario_id, dados.acao, dados.codigo
    )
    return ElevacaoTotpSaida(
        elevado=resultado.elevacao is not None,
        motivo=resultado.motivo,
        elevacao=(
            ElevacaoSaida.model_validate(resultado.elevacao)
            if resultado.elevacao is not None
            else None
        ),
    )


def abrir_sessao_pagador(
    request: Request, sessao: Session, usuario: UsuarioPagador
) -> SessaoPagadorSaida:
    iniciar_sessao(request, PapelSessao.usuario_pagador, usuario.id)
    return descrever_sessao_pagador(sessao, usuario.id)


def descrever_sessao_pagador(sessao: Session, usuario_id: UUID) -> SessaoPagadorSaida:
    usuario, pagador = servico.obter_usuario_pagador(sessao, usuario_id)
    return SessaoPagadorSaida(
        pagador_id=pagador.id, cnpj=pagador.cnpj, nome=pagador.nome, email=usuario.email
    )


@router.post("/pagador/cadastro", response_model=SessaoPagadorSaida, status_code=201)
def cadastrar_pagador(
    dados: CadastroPagadorEntrada, request: Request, sessao: SessaoBanco
) -> SessaoPagadorSaida:
    usuario = servico.cadastrar_pagador(
        sessao, dados.cnpj, dados.nome, dados.email, dados.senha
    )
    return abrir_sessao_pagador(request, sessao, usuario)


@router.post("/pagador/login", response_model=LoginPagadorSaida)
def entrar_pagador(
    dados: LoginPagadorEntrada, request: Request, sessao: SessaoBanco
) -> LoginPagadorSaida:
    resultado = servico.entrar_pagador(sessao, dados.email, dados.senha)
    if resultado.usuario is None:
        return LoginPagadorSaida(
            autenticado=False,
            motivo=resultado.motivo,
            bloqueado_ate=resultado.bloqueado_ate,
            sessao=None,
        )
    return LoginPagadorSaida(
        autenticado=True,
        motivo=None,
        sessao=abrir_sessao_pagador(request, sessao, resultado.usuario),
    )


@router.get("/pagador/sessao", response_model=SessaoPagadorSaida)
def obter_sessao_pagador(
    sessao: SessaoBanco, usuario: UsuarioPagadorLogado
) -> SessaoPagadorSaida:
    return descrever_sessao_pagador(sessao, usuario.usuario_id)
