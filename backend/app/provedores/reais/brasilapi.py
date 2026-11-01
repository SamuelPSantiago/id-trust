import logging
import re
from http import HTTPStatus

import httpx

from app.provedores.formatos import ler_cnpj_brasilapi
from app.provedores.interfaces import ConsultaCnpjIndisponivel, DadosEmpresa

URL_CNPJ_BRASILAPI = "https://brasilapi.com.br/api/cnpj/v1/{cnpj}"
TIMEOUT_SEGUNDOS = 5.0
FONTE_CNPJ_BRASILAPI = "Receita Federal: situação cadastral e QSA (BrasilAPI)"
MENSAGEM_INDISPONIVEL = (
    "A consulta de CNPJ está indisponível no momento. Tente novamente em instantes."
)
CNPJ_SO_DIGITOS = re.compile(r"\d{14}")
NAO_ENCONTRADO = {HTTPStatus.NOT_FOUND, HTTPStatus.BAD_REQUEST}
CAMPOS_TEXTO = ("cnpj", "razao_social", "descricao_situacao_cadastral")

logger = logging.getLogger("idtrust")


def registrar_falha(cnpj: str, motivo: str) -> ConsultaCnpjIndisponivel:
    # O corpo da resposta traz nomes e CPFs mascarados do QSA: só CNPJ e motivo
    logger.warning("Consulta de CNPJ %s na BrasilAPI falhou: %s", cnpj, motivo)
    return ConsultaCnpjIndisponivel(MENSAGEM_INDISPONIVEL)


class ConsultaCnpjBrasilApi:
    def consultar(self, cnpj: str) -> DadosEmpresa | None:
        if not CNPJ_SO_DIGITOS.fullmatch(cnpj):
            return None
        try:
            resposta = httpx.get(
                URL_CNPJ_BRASILAPI.format(cnpj=cnpj), timeout=TIMEOUT_SEGUNDOS
            )
        except httpx.HTTPError as erro:
            raise registrar_falha(cnpj, type(erro).__name__) from erro
        if resposta.status_code in NAO_ENCONTRADO:
            return None
        if resposta.status_code != HTTPStatus.OK:
            raise registrar_falha(cnpj, f"HTTP {resposta.status_code}")
        try:
            payload = resposta.json()
            if not isinstance(payload, dict) or not all(
                isinstance(payload.get(campo), str) for campo in CAMPOS_TEXTO
            ):
                raise TypeError("payload fora do formato da BrasilAPI")
            return ler_cnpj_brasilapi(payload, FONTE_CNPJ_BRASILAPI)
        except (ValueError, KeyError, TypeError) as erro:
            raise registrar_falha(cnpj, type(erro).__name__) from erro
