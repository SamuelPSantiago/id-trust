"""Leitura da Sepolia por JSON-RPC: RegistroOficial e busca de transações."""

import logging

import httpx
from eth_utils import keccak

from app.core.config import obter_configuracao

logger = logging.getLogger("idtrust")
EXPLORADOR = "https://sepolia.etherscan.io"
SELETOR_CONSULTAR = keccak(text="consultar(bytes32)")[:4]


class RedeIndisponivel(Exception):
    pass


def chamar(metodo: str, parametros: list) -> object:
    try:
        resposta = httpx.post(
            obter_configuracao().sepolia_rpc_url,
            json={"jsonrpc": "2.0", "id": 1, "method": metodo, "params": parametros},
            timeout=5,
        )
        corpo = resposta.json()
    except (httpx.HTTPError, ValueError) as erro:
        logger.warning("Sepolia indisponível em %s: %s", metodo, erro)
        raise RedeIndisponivel from erro
    if "error" in corpo:
        raise RedeIndisponivel(str(corpo["error"]))
    return corpo["result"]


def consultar_registro(id_item: bytes) -> bool | None:
    """True/False pelo contrato; None quando não há contrato configurado."""
    contrato = obter_configuracao().registro_contrato
    if not contrato:
        return None
    dados = "0x" + (SELETOR_CONSULTAR + id_item).hex()
    resultado = chamar("eth_call", [{"to": contrato, "data": dados}, "latest"])
    # Primeira palavra de 32 bytes é o bool `ativo`.
    return int(str(resultado)[2:66] or "0", 16) == 1


def buscar_transacao(hash_tx: str) -> dict | None:
    tx = chamar("eth_getTransactionByHash", [hash_tx])
    if not isinstance(tx, dict):
        return None
    return {"de": tx.get("from"), "para": tx.get("to"), "dados": tx.get("input")}


def link_contrato() -> str | None:
    contrato = obter_configuracao().registro_contrato
    return f"{EXPLORADOR}/address/{contrato}" if contrato else None
