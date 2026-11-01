import importlib
import importlib.util
import pkgutil
from uuid import UUID

from sqlalchemy import text
from sqlalchemy.exc import OperationalError, ProgrammingError
from sqlalchemy.orm import Session

import app.modulos
from app.core.banco import Base, SessaoLocal
from app.modulos.autenticacao import servico as autenticacao
from app.modulos.vinculo import servico as vinculo

SENHA_DEMO = "idtrust-demo"

PAGADORES = (
    ("66777888000181", "INDÚSTRIA ALFA S.A.", "carla@alfa.exemplo.com.br"),
    ("77888999000181", "COMÉRCIO BETA LTDA", "paula@beta.exemplo.com.br"),
)

# O TRUNCATE precisa de todas as tabelas no metadata, e não só das que o seed usa.
for modulo in pkgutil.iter_modules(app.modulos.__path__):
    nome_modelos = f"app.modulos.{modulo.name}.modelos"
    if importlib.util.find_spec(nome_modelos) is not None:
        importlib.import_module(nome_modelos)


def limpar_tabelas(sessao: Session) -> None:
    tabelas = ", ".join(f'"{tabela.name}"' for tabela in Base.metadata.sorted_tables)
    sessao.execute(text(f"TRUNCATE TABLE {tabelas} RESTART IDENTITY CASCADE"))


def recriar_cenarios(sessao: Session) -> list[UUID]:
    limpar_tabelas(sessao)
    ids = []
    for cnpj, nome, email in PAGADORES:
        pagador = vinculo.criar_pagador(sessao, cnpj, nome)
        autenticacao.criar_usuario_pagador(sessao, pagador.id, email, SENHA_DEMO)
        ids.append(pagador.id)
    return ids


def main() -> None:
    try:
        with SessaoLocal() as sessao, sessao.begin():
            recriar_cenarios(sessao)
    except ProgrammingError as erro:
        raise SystemExit(
            'Tabelas ausentes. Rode "uv run alembic upgrade head" antes do seed.'
        ) from erro
    except OperationalError as erro:
        raise SystemExit(
            'Banco indisponível. Suba o Postgres com "docker compose up -d db".'
        ) from erro
    print(f"Seed concluído: 2 pagadores e 2 usuários (senha: {SENHA_DEMO}).")


if __name__ == "__main__":
    main()
