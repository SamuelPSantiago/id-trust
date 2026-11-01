from uuid import UUID

from pwdlib import PasswordHash
from sqlalchemy import select
from sqlalchemy.orm import Session

from app.core.erros import NaoEncontrado
from app.modulos.autenticacao.modelos import Representante, UsuarioPagador

HASH_SENHA = PasswordHash.recommended()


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
    sessao: Session, identidade_id: UUID
) -> Representante:
    representante = sessao.scalar(
        select(Representante).where(Representante.identidade_id == identidade_id)
    )
    if representante is None:
        raise NaoEncontrado("Representante não encontrado.")
    return representante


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
