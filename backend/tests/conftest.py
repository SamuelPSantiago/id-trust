import os
import re
from collections.abc import Callable, Iterator
from dataclasses import dataclass
from pathlib import Path
from typing import Any
from uuid import UUID

import pytest
from sqlalchemy.engine import make_url

URL_TESTE = os.environ.get(
    "DATABASE_URL_TESTE",
    "postgresql+psycopg://idtrust:idtrust@localhost:5432/idtrust_teste",
)
# pytest.exit durante a importação do conftest sairia com 4 e um ImportError.
if not (make_url(URL_TESTE).database or "").endswith("_teste"):
    raise SystemExit(
        "DATABASE_URL_TESTE precisa apontar para um banco com sufixo _teste"
    )
os.environ["DATABASE_URL"] = URL_TESTE
os.environ["PROVEDORES"] = "simulado"
# O TestClient fala com http://testserver, e um cookie Secure não voltaria nele.
os.environ["COOKIE_SECURE"] = "false"
# O .env de desenvolvimento liga o atalho, e os testes precisam da validação real.
os.environ["CODIGO_LIVRE_DEMO"] = "false"

# banco.py cria o engine na importação, a partir da configuração lida acima.
from alembic.config import Config  # noqa: E402
from fastapi.testclient import TestClient  # noqa: E402
from sqlalchemy import select, text  # noqa: E402
from sqlalchemy.exc import OperationalError  # noqa: E402
from sqlalchemy.orm import Session  # noqa: E402

from alembic import command  # noqa: E402
from app import seed  # noqa: E402
from app.core.banco import SessaoLocal, engine  # noqa: E402
from app.main import app  # noqa: E402
from app.modulos.canal.modelos import MensagemCaixaSaida  # noqa: E402
from tests.cenarios import Cenario  # noqa: E402


@dataclass(frozen=True)
class PagadorCenario:
    id: UUID
    cnpj: str
    nome: str
    email: str
    senha: str


@dataclass(frozen=True)
class PagadoresCenario:
    a: PagadorCenario
    b: PagadorCenario


@pytest.fixture(scope="session", autouse=True)
def banco_teste() -> None:
    nome_banco = make_url(URL_TESTE).database
    try:
        with engine.connect() as conexao:
            conexao.execute(text("SELECT 1"))
    except OperationalError as erro:
        if "does not exist" in str(erro):
            pytest.exit(
                f"Banco {nome_banco} não existe. Crie com: "
                f"docker compose exec db createdb -U idtrust {nome_banco}",
                returncode=1,
            )
        pytest.exit(
            f"Banco {nome_banco} inacessível; suba com docker compose up -d db",
            returncode=1,
        )

    # Sem arquivo .ini, o env.py não chama fileConfig, que desativaria o logger idtrust.
    cfg = Config()
    cfg.set_main_option(
        "script_location", str(Path(__file__).resolve().parents[1] / "alembic")
    )
    command.upgrade(cfg, "head")


@pytest.fixture(autouse=True)
def banco_limpo() -> None:
    with SessaoLocal() as sessao, sessao.begin():
        seed.limpar_tabelas(sessao)


@pytest.fixture
def cliente() -> Iterator[TestClient]:
    with TestClient(app) as cliente:
        yield cliente


@pytest.fixture
def sessao() -> Iterator[Session]:
    with SessaoLocal() as sessao:
        yield sessao


@pytest.fixture
def pagadores() -> PagadoresCenario:
    with SessaoLocal() as sessao, sessao.begin():
        ids = seed.recriar_cenarios(sessao)
    a, b = (
        PagadorCenario(id=id_, cnpj=cnpj, nome=nome, email=email, senha=seed.SENHA_DEMO)
        for id_, (cnpj, nome, email) in zip(ids, seed.PAGADORES, strict=True)
    )
    return PagadoresCenario(a=a, b=b)


@pytest.fixture
def cadastrar_e_confirmar(
    cliente: TestClient,
) -> Callable[[Cenario], dict[str, Any]]:
    def cadastrar(cenario: Cenario) -> dict[str, Any]:
        resposta = cliente.post(
            "/api/identidades",
            json={
                "cnpj": cenario.cnpj,
                "nome": cenario.representante_nome,
                "cpf": cenario.representante_cpf,
                "email": cenario.representante_email,
                "canal_tipo": "email",
                "canal_destino": cenario.representante_email,
            },
        )
        assert resposta.status_code == 201, resposta.text
        identidade_id = resposta.json()["id"]
        with SessaoLocal() as sessao:
            corpo = sessao.scalars(
                select(MensagemCaixaSaida.corpo)
                .where(MensagemCaixaSaida.destino == cenario.representante_email)
                .order_by(MensagemCaixaSaida.criada_em.desc())
            ).first()
        assert corpo is not None
        codigo = re.search(r"\d{6}", corpo)
        assert codigo is not None
        confirmacao = cliente.post(
            f"/api/identidades/{identidade_id}/canal/confirmacao",
            json={"codigo": codigo.group()},
        )
        assert confirmacao.status_code == 200, confirmacao.text
        return confirmacao.json()

    return cadastrar
