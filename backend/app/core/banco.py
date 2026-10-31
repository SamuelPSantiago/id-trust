from collections.abc import Iterator
from typing import Annotated

from fastapi import Depends
from sqlalchemy import MetaData, create_engine, text
from sqlalchemy.exc import OperationalError
from sqlalchemy.orm import DeclarativeBase, Session, sessionmaker

from app.core.config import obter_configuracao
from app.core.erros import BancoIndisponivel


class Base(DeclarativeBase):
    metadata = MetaData(
        naming_convention={
            "ix": "ix_%(column_0_label)s",
            "uq": "uq_%(table_name)s_%(column_0_name)s",
            "ck": "ck_%(table_name)s_%(constraint_name)s",
            "fk": "fk_%(table_name)s_%(column_0_name)s_%(referred_table_name)s",
            "pk": "pk_%(table_name)s",
        }
    )


engine = create_engine(
    obter_configuracao().database_url, pool_pre_ping=True, hide_parameters=True
)
SessaoLocal = sessionmaker(bind=engine, expire_on_commit=False)


def obter_sessao() -> Iterator[Session]:
    with SessaoLocal() as sessao, sessao.begin():
        yield sessao


# Com o escopo padrão ("request"), o commit rodaria depois de a resposta sair, e
# uma falha no commit chegaria ao cliente como sucesso.
SessaoBanco = Annotated[Session, Depends(obter_sessao, scope="function")]


def verificar_banco(sessao: Session) -> None:
    try:
        sessao.execute(text("SELECT 1"))
    except OperationalError as erro:
        raise BancoIndisponivel("Banco de dados indisponível.") from erro
