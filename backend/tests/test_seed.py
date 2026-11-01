import pyotp
from fastapi.testclient import TestClient
from sqlalchemy import select
from sqlalchemy.orm import Session

from app import seed
from app.modulos.identidade.modelos import Identidade


def test_seed_deixa_cada_cenario_na_etapa_do_readme_e_com_login_por_totp(
    cliente: TestClient, sessao: Session
) -> None:
    seed.main(com_cenarios=True)

    status = dict(sessao.execute(select(Identidade.cnpj, Identidade.status)).all())
    assert status == {
        "11222333000181": "ativa",
        "22333444000181": "em_revisao",
        "33444555000181": "em_verificacao",
        "44555666000181": "em_revisao",
    }
    resposta = cliente.post(
        "/api/autenticacao/login/totp",
        json={
            "cnpj": "11222333000181",
            "codigo": pyotp.TOTP(seed.SEGREDO_TOTP_DEMO).now(),
        },
    )
    assert resposta.json()["autenticado"] is True

    # O start do container roda com --se-vazio: com dados no banco, não apaga nada.
    seed.main(com_cenarios=True, se_vazio=True)
    assert cliente.get("/api/autenticacao/sessao").status_code == 200

    integracoes = cliente.get("/api/integracoes").json()
    assert integracoes["chave_api"]["chave"].startswith("idt_")
    assert {(w["destino"], w["ultimo_status"]) for w in integracoes["webhooks"]} == {
        ("erp", 200),
        ("crm", 503),
    }
