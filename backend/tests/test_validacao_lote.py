import pyotp
from fastapi.testclient import TestClient
from sqlalchemy import select
from sqlalchemy.orm import Session

from app import seed
from app.modulos.trilha.modelos import EventoTrilha
from app.provedores.simulados.cenarios import CHAVE_ALEATORIA_HORIZONTE
from tests.test_integracoes import montar_codigo_barras, montar_linha_digitavel


def test_validacao_lote_diz_por_linha_se_o_cnpj_esta_verificado_e_a_conta_confere(
    cliente: TestClient,
) -> None:
    # Maiúscula: a comparação da chave aleatória ignora a caixa.
    linhas = [
        {"cnpj": "11.222.333/0001-81", "chave_pix": CHAVE_ALEATORIA_HORIZONTE.upper()}
    ]
    sem_login = cliente.post("/api/identidades/validacao-lote", json={"linhas": linhas})
    assert sem_login.status_code in (401, 403)

    seed.main(com_cenarios=True)
    cliente.post(
        "/api/autenticacao/login/totp",
        json={
            "cnpj": "11222333000181",
            "codigo": pyotp.TOTP(seed.SEGREDO_TOTP_DEMO).now(),
        },
    )
    conta_aurora = {"banco": "341", "agencia": "4321", "conta": "98765-4"}
    linhas += [
        {"cnpj": "11222333000181", "chave_pix": "outra@chave.com"},
        {"cnpj": "11222333000181", "banco": "001", "agencia": "1234", "conta": "1"},
        {"cnpj": "11222333000181"},
        {"cnpj": "44555666000181", **conta_aurora},
        {"cnpj": "11444777000161"},
        {"cnpj": "12345678000100"},
    ]
    resposta = cliente.post("/api/identidades/validacao-lote", json={"linhas": linhas})

    assert resposta.status_code == 200
    assert [(r["situacao"], r["conta"]) for r in resposta.json()] == [
        ("verificada", "confere"),
        ("verificada", "diverge"),
        ("verificada", "diverge"),
        ("verificada", None),
        ("nao_verificada", "diverge"),
        ("nao_cadastrado", None),
        ("cnpj_invalido", None),
    ]
    assert resposta.json()[0]["razao_social"] == "METALURGICA HORIZONTE LTDA"


def test_painel_valida_boleto_e_conta_sem_guardar_historico(
    cliente: TestClient, sessao: Session
) -> None:
    seed.main(com_cenarios=True)
    cliente.post(
        "/api/autenticacao/login/totp",
        json={
            "cnpj": "11222333000181",
            "codigo": pyotp.TOTP(seed.SEGREDO_TOTP_DEMO).now(),
        },
    )
    linha = montar_linha_digitavel(montar_codigo_barras("341", 2600, 99990))

    boleto = cliente.post(
        "/api/identidades/validacao-boleto",
        json={
            "cnpj_fornecedor": "11.222.333/0001-81",
            "linha_digitavel": linha,
            "cnpj_beneficiario": "44555666000181",
        },
    )
    conta = cliente.post(
        "/api/identidades/validacao-conta",
        json={
            "cnpj_fornecedor": "11222333000181",
            "conta": {"tipo": "chave_pix", "chave": CHAVE_ALEATORIA_HORIZONTE},
        },
    )

    assert boleto.status_code == 200, boleto.text
    assert boleto.json()["resultado"] == "diverge"
    assert boleto.json()["boleto"]["valor"] == "999.90"
    assert conta.json()["resultado"] == "confere"
    tipos = sessao.scalars(select(EventoTrilha.tipo)).all()
    assert not [t for t in tipos if t.startswith("validacao")]
