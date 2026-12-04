import hashlib
import logging
from http import HTTPStatus
from typing import Any
from uuid import UUID

import httpx

from app.provedores.formatos import ler_sessao_didit
from app.provedores.interfaces import ProvaDeVidaIndisponivel, TransacaoProvaDeVida

URL_SESSAO_DIDIT = "https://verification.didit.me/v3/session/"
TIMEOUT_SEGUNDOS = 10.0
FONTE_DIDIT = "Didit: documento com foto, selfie ao vivo e CPF"
MENSAGEM_INDISPONIVEL = (
    "A prova de vida está indisponível no momento. Tente novamente em instantes."
)

logger = logging.getLogger("idtrust")


def registrar_falha(motivo: str) -> ProvaDeVidaIndisponivel:
    # A resposta traz nome e documento do representante: só o motivo vai ao log
    logger.warning("Prova de vida no Didit falhou: %s", motivo)
    return ProvaDeVidaIndisponivel(MENSAGEM_INDISPONIVEL)


class ProvaDeVidaDidit:
    def __init__(self, api_key: str, workflow_id: str, callback_url: str):
        self.api_key = api_key
        self.workflow_id = workflow_id
        self.callback_url = callback_url

    def requisitar(self, metodo: str, url: str, **kwargs: Any) -> httpx.Response:
        try:
            return httpx.request(
                metodo,
                url,
                headers={"x-api-key": self.api_key},
                timeout=TIMEOUT_SEGUNDOS,
                **kwargs,
            )
        except httpx.HTTPError as erro:
            raise registrar_falha(type(erro).__name__) from erro

    def ler(self, resposta: httpx.Response) -> TransacaoProvaDeVida:
        try:
            return ler_sessao_didit(resposta.json(), FONTE_DIDIT)
        except (ValueError, KeyError, TypeError, AttributeError) as erro:
            raise registrar_falha(type(erro).__name__) from erro

    def iniciar(self, cpf: str, motivo: str) -> TransacaoProvaDeVida:
        resposta = self.requisitar(
            "POST",
            URL_SESSAO_DIDIT,
            json={
                "workflow_id": self.workflow_id,
                # Hash, não o CPF: o Didit devolve a sessão aberta para o mesmo valor
                "vendor_data": hashlib.sha256(cpf.encode()).hexdigest(),
                "callback": self.callback_url,
                "language": "pt-BR",
                "metadata": {"motivo": motivo},
                "expected_details": {
                    "identification_number": cpf,
                    "id_country": "BRA",
                },
            },
        )
        if resposta.status_code not in {HTTPStatus.OK, HTTPStatus.CREATED}:
            raise registrar_falha(f"HTTP {resposta.status_code}")
        return self.ler(resposta)

    def consultar(self, transacao_id: str) -> TransacaoProvaDeVida | None:
        try:
            transacao_id = str(UUID(transacao_id))
        except ValueError:
            return None
        resposta = self.requisitar("GET", f"{URL_SESSAO_DIDIT}{transacao_id}/decision/")
        if resposta.status_code == HTTPStatus.NOT_FOUND:
            return None
        if resposta.status_code != HTTPStatus.OK:
            raise registrar_falha(f"HTTP {resposta.status_code}")
        return self.ler(resposta)
