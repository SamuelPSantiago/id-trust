"""Laboratório de segurança (desafio 10): cada teste prova que uma falha fechou.

Numeração igual à de docs/desafio-10/laboratorio.md.
"""

import pyotp
import pytest
from cryptography.fernet import Fernet
from fastapi.testclient import TestClient
from pydantic import ValidationError

from app import seed
from app.core.config import Configuracao
from tests.cenarios import CENARIO_APROVADO, CENARIO_FORA_DO_QSA


def entrar_com_totp(cliente: TestClient, cnpj: str) -> None:
    resposta = cliente.post(
        "/api/autenticacao/login/totp",
        json={"cnpj": cnpj, "codigo": pyotp.TOTP(seed.SEGREDO_TOTP_DEMO).now()},
    )
    assert resposta.status_code == 200, resposta.text


def test_falha_4_reenvio_de_codigo_tem_limite(cliente: TestClient) -> None:
    cenario = CENARIO_APROVADO
    identidade_id = cliente.post(
        "/api/identidades",
        json={
            "cnpj": cenario.cnpj,
            "nome": cenario.representante_nome,
            "cpf": cenario.representante_cpf,
            "email": cenario.representante_email,
            "canal_tipo": "email",
            "canal_destino": cenario.representante_email,
        },
    ).json()["id"]

    reenvios = [
        cliente.post(f"/api/identidades/{identidade_id}/canal/codigo").status_code
        for _ in range(3)
    ]

    # Envio inicial + 2 reenvios passam; o terceiro reenvio esbarra no limite.
    assert reenvios == [204, 204, 429]


def test_falha_5_quem_nao_passou_na_verificacao_nao_consulta_contas(
    cliente: TestClient,
) -> None:
    seed.main(com_cenarios=True)
    entrar_com_totp(cliente, CENARIO_FORA_DO_QSA.cnpj)
    linhas = [{"cnpj": "11222333000181", "chave_pix": "qualquer@chave.com"}]

    lote = cliente.post("/api/identidades/validacao-lote", json={"linhas": linhas})
    conta = cliente.post(
        "/api/identidades/validacao-conta",
        json={
            "cnpj_fornecedor": "11222333000181",
            "conta": {"chave_pix": "qualquer@chave.com"},
        },
    )

    assert lote.status_code == 409
    assert lote.json()["erro"]["codigo"] == "identidade_nao_ativa"
    assert conta.status_code == 409


def test_falha_5_quem_esta_ativo_continua_consultando(cliente: TestClient) -> None:
    seed.main(com_cenarios=True)
    entrar_com_totp(cliente, CENARIO_APROVADO.cnpj)

    lote = cliente.post(
        "/api/identidades/validacao-lote",
        json={"linhas": [{"cnpj": "11222333000181"}]},
    )

    assert lote.status_code == 200


@pytest.mark.parametrize(
    "segredo", ["troque-por-um-valor-aleatorio", "curta", "ci-somente-teste"]
)
def test_falha_6_secret_key_fraca_impede_a_subida(segredo: str) -> None:
    with pytest.raises(ValidationError, match="SECRET_KEY fraca"):
        Configuracao(
            database_url="postgresql://x",
            secret_key=segredo,
            chave_criptografia=Fernet.generate_key().decode(),
        )


def test_falha_7_login_por_ip_tem_limite(cliente: TestClient) -> None:
    respostas = [
        cliente.post(
            "/api/autenticacao/login/totp",
            json={"cnpj": "11222333000181", "codigo": "000000"},
        ).status_code
        for _ in range(11)
    ]

    assert 429 not in respostas[:10]
    assert respostas[10] == 429
