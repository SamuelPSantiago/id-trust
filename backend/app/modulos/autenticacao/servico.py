from uuid import UUID

from pwdlib import PasswordHash
from sqlalchemy.orm import Session

from app.modulos.autenticacao.modelos import UsuarioPagador

HASH_SENHA = PasswordHash.recommended()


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
