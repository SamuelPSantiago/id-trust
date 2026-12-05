from typing import Any

import pytest

from app.provedores.formatos import ler_sessao_didit
from app.provedores.interfaces import StatusProvaDeVida

CPF = "12345678909"
URL = "https://verify.didit.me/session/abc"


def sessao(status: str, numero_no_documento: str | None = None) -> dict[str, Any]:
    payload: dict[str, Any] = {
        "session_id": "4c5c7f3a-1f82-4f3b-8d8e-1a8d2d2f9b7a",
        "status": status,
        "url": URL,
        "expected_details": {"identification_number": CPF},
    }
    if numero_no_documento is not None:
        payload["id_verifications"] = [
            {"status": "Approved", "personal_number": numero_no_documento}
        ]
    return payload


@pytest.mark.parametrize(
    ("status", "documento", "esperado", "com_url"),
    [
        ("Not Started", None, StatusProvaDeVida.pendente, True),
        ("In Progress", None, StatusProvaDeVida.pendente, True),
        ("In Review", None, StatusProvaDeVida.pendente, False),
        ("APPROVED", "123.456.789-09", StatusProvaDeVida.autorizada, False),
        ("Approved", "98765432100", StatusProvaDeVida.negada, False),
        ("Approved", None, StatusProvaDeVida.negada, False),
        ("Declined", None, StatusProvaDeVida.negada, False),
        ("Abandoned", None, StatusProvaDeVida.cancelada, False),
    ],
)
def test_decisao_do_didit(
    status: str, documento: str | None, esperado: StatusProvaDeVida, com_url: bool
) -> None:
    transacao = ler_sessao_didit(sessao(status, documento), "Didit")
    assert transacao.status == esperado
    assert transacao.url == (URL if com_url else None)
    assert (transacao.respondida_em is None) == (esperado == StatusProvaDeVida.pendente)
