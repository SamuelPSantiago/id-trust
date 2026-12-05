"""Leitura da Sepolia por JSON-RPC: RegistroOficial e busca de transações."""

import logging

import httpx
from eth_utils import keccak

from app.core.config import obter_configuracao
from app.modulos.oficial.registro import conta_oficial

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


def consultar_registro(id_item: bytes) -> str | None:
    """Situação no contrato: ativo, revogado ou ausente (nunca gravado, ou
    transação ainda na fila). None quando não há contrato configurado."""
    contrato = obter_configuracao().registro_contrato
    if not contrato:
        return None
    dados = "0x" + (SELETOR_CONSULTAR + id_item).hex()
    resposta = str(chamar("eth_call", [{"to": contrato, "data": dados}, "latest"]))
    # Três palavras de 32 bytes: ativo, tipo, desde.
    ativo = int(resposta[2:66] or "0", 16) == 1
    desde = int(resposta[130:194] or "0", 16)
    if ativo:
        return "ativo"
    return "revogado" if desde else "ausente"


def buscar_transacao(hash_tx: str) -> dict | None:
    tx = chamar("eth_getTransactionByHash", [hash_tx])
    if not isinstance(tx, dict):
        return None
    return {"de": tx.get("from"), "para": tx.get("to"), "dados": tx.get("input")}


SELETOR_REGISTRAR = keccak(text="registrar(bytes32[],uint8)")[:4]
SELETOR_REVOGAR = keccak(text="revogar(bytes32)")[:4]
CHAIN_ID_SEPOLIA = 11155111


def palavra(valor: int) -> bytes:
    return valor.to_bytes(32, "big")


def enviar(dados: bytes) -> str | None:
    """Assina com a carteira oficial e envia ao RegistroOficial; devolve o hash.

    Não espera a mineração: o canal já vale pelo registro assinado, e a prova
    on-chain chega em segundos. Sem rede, o canal fica salvo e o erro vai ao log.
    """
    contrato = obter_configuracao().registro_contrato
    if not contrato:
        return None
    conta = conta_oficial()
    try:
        nonce = int(
            str(chamar("eth_getTransactionCount", [conta.address, "pending"])), 16
        )
        preco = int(str(chamar("eth_gasPrice", [])), 16)
        assinada = conta.sign_transaction(
            {
                "to": contrato,
                "data": "0x" + dados.hex(),
                "value": 0,
                "nonce": nonce,
                "gas": 150_000,
                # Folga para não ficar preso na fila da rede de teste.
                "gasPrice": preco * 2,
                "chainId": CHAIN_ID_SEPOLIA,
            }
        )
        hash_tx = chamar(
            "eth_sendRawTransaction", ["0x" + assinada.raw_transaction.hex()]
        )
    except RedeIndisponivel:
        logger.warning("Canal salvo, mas a gravação na Sepolia falhou.")
        return None
    return str(hash_tx)


def registrar_onchain(id_item: bytes, tipo: int) -> str | None:
    # registrar(bytes32[] ids, uint8 tipo): offset do array, tipo, tamanho, item.
    return enviar(
        SELETOR_REGISTRAR + palavra(64) + palavra(tipo) + palavra(1) + id_item
    )


def revogar_onchain(id_item: bytes) -> str | None:
    return enviar(SELETOR_REVOGAR + id_item)


def link_transacao(hash_tx: str | None) -> str | None:
    return f"{EXPLORADOR}/tx/{hash_tx}" if hash_tx else None


def link_contrato() -> str | None:
    contrato = obter_configuracao().registro_contrato
    return f"{EXPLORADOR}/address/{contrato}" if contrato else None
