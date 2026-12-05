"""Modo de demonstração: entrega o código só das contas do seed, e só quando ligado."""

import pyotp
import pytest
from fastapi.testclient import TestClient

from app import seed
from app.core.config import obter_configuracao
from tests.cenarios import CENARIO_APROVADO


@pytest.fixture
def modo_demo(monkeypatch: pytest.MonkeyPatch) -> None:
    monkeypatch.setattr(obter_configuracao(), "modo_demo", True)


def test_desligado_responde_404(cliente: TestClient) -> None:
    assert cliente.get("/api/autenticacao/demo").status_code == 404


def test_lista_as_contas_do_seed_e_o_codigo_vale_no_login(
    cliente: TestClient, modo_demo: None
) -> None:
    seed.main(com_cenarios=True)

    demo = cliente.get("/api/autenticacao/demo").json()

    assert demo["codigo"] == pyotp.TOTP(seed.SEGREDO_TOTP_DEMO).now()
    assert 1 <= demo["segundos_restantes"] <= 30
    assert len(demo["contas"]) == 4
    assert CENARIO_APROVADO.cnpj in {c["cnpj"] for c in demo["contas"]}
    login = cliente.post(
        "/api/autenticacao/login/totp",
        json={"cnpj": CENARIO_APROVADO.cnpj, "codigo": demo["codigo"]},
    )
    assert login.json()["autenticado"] is True, login.text


def test_conta_com_outro_segredo_nao_aparece(
    cliente: TestClient, modo_demo: None, cadastrar_e_confirmar
) -> None:
    # Identidade criada pelo fluxo normal, sem app autenticador do seed.
    cadastrar_e_confirmar(CENARIO_APROVADO)

    assert cliente.get("/api/autenticacao/demo").json()["contas"] == []
