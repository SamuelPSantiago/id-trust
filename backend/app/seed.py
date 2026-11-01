import importlib
import importlib.util
import pkgutil

from sqlalchemy import text
from sqlalchemy.exc import OperationalError, ProgrammingError
from sqlalchemy.orm import Session

import app.modulos
from app.core.banco import Base, SessaoLocal

# O TRUNCATE precisa de todas as tabelas no metadata, e não só das que o seed usa.
for modulo in pkgutil.iter_modules(app.modulos.__path__):
    nome_modelos = f"app.modulos.{modulo.name}.modelos"
    if importlib.util.find_spec(nome_modelos) is not None:
        importlib.import_module(nome_modelos)


def limpar_tabelas(sessao: Session) -> None:
    tabelas = ", ".join(f'"{tabela.name}"' for tabela in Base.metadata.sorted_tables)
    sessao.execute(text(f"TRUNCATE TABLE {tabelas} RESTART IDENTITY CASCADE"))


def main() -> None:
    try:
        with SessaoLocal() as sessao, sessao.begin():
            limpar_tabelas(sessao)
    except ProgrammingError as erro:
        raise SystemExit(
            'Tabelas ausentes. Rode "uv run alembic upgrade head" antes do seed.'
        ) from erro
    except OperationalError as erro:
        raise SystemExit(
            'Banco indisponível. Suba o Postgres com "docker compose up -d db".'
        ) from erro
    print("Banco limpo: as contas são criadas pelo cadastro.")


if __name__ == "__main__":
    main()
