from collections.abc import Callable
from dataclasses import dataclass
from enum import StrEnum
from functools import lru_cache
from typing import Any
from uuid import UUID

from cryptography.fernet import Fernet
from fastapi import Request
from sqlalchemy import Dialect, LargeBinary
from sqlalchemy.types import TypeDecorator

from app.core.config import obter_configuracao
from app.core.erros import NaoAutenticado, SemPermissao


@lru_cache
def obter_fernet() -> Fernet:
    return Fernet(obter_configuracao().chave_criptografia)


class CampoCifrado(TypeDecorator[str]):
    impl = LargeBinary
    cache_ok = True

    def process_bind_param(self, value: str | None, dialect: Dialect) -> Any:
        if value is None:
            return None
        return obter_fernet().encrypt(value.encode())

    def process_result_value(self, value: Any | None, dialect: Dialect) -> str | None:
        if value is None:
            return None
        # Sem capturar InvalidToken: chave trocada é falha de servidor (500).
        return obter_fernet().decrypt(value).decode()


class PapelSessao(StrEnum):
    representante = "representante"
    usuario_pagador = "usuario_pagador"


@dataclass(frozen=True)
class UsuarioSessao:
    papel: PapelSessao
    usuario_id: UUID


def iniciar_sessao(request: Request, papel: PapelSessao, usuario_id: UUID) -> None:
    # Limpar antes de gravar evita fixação de sessão.
    request.session.clear()
    request.session.update({"papel": papel.value, "usuario_id": str(usuario_id)})


def encerrar_sessao(request: Request) -> None:
    request.session.clear()


def obter_usuario_sessao(request: Request) -> UsuarioSessao:
    try:
        return UsuarioSessao(
            papel=PapelSessao(request.session["papel"]),
            usuario_id=UUID(request.session["usuario_id"]),
        )
    except (KeyError, ValueError) as erro:
        raise NaoAutenticado("Sessão ausente ou expirada.") from erro


CHAVE_CADASTRO = "cadastro_identidade_id"
# Desafios em base64url: não são segredo, e o cookie é assinado.
CHAVE_DESAFIO_REGISTRO = "webauthn_desafio_registro"
CHAVE_DESAFIO_LOGIN = "webauthn_desafio_login"
CHAVE_LOGIN_IDENTIDADE = "login_identidade_id"
CHAVE_DESAFIO_ELEVACAO = "webauthn_desafio_elevacao"
CHAVE_ACAO_ELEVACAO = "elevacao_acao"


def marcar_cadastro_em_andamento(request: Request, identidade_id: UUID) -> None:
    request.session[CHAVE_CADASTRO] = str(identidade_id)


def iniciar_sessao_representante(
    request: Request, representante_id: UUID, identidade_id: UUID
) -> None:
    # iniciar_sessao limpa a sessão; o marcador volta para reabrir o cadastro.
    iniciar_sessao(request, PapelSessao.representante, representante_id)
    marcar_cadastro_em_andamento(request, identidade_id)


def obter_cadastro_em_andamento(request: Request) -> UUID:
    try:
        return UUID(request.session[CHAVE_CADASTRO])
    except (KeyError, ValueError, TypeError) as erro:
        raise SemPermissao("Este cadastro não foi iniciado neste navegador.") from erro


def exigir_papel(papel: PapelSessao) -> Callable[[Request], UsuarioSessao]:
    def verificar_papel(request: Request) -> UsuarioSessao:
        usuario = obter_usuario_sessao(request)
        if usuario.papel != papel:
            raise SemPermissao("Acesso não permitido para este perfil.")
        return usuario

    return verificar_papel
