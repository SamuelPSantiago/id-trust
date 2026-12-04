"""Registro dos canais oficiais, assinado pela carteira oficial (EIP-191).

Quem verifica não precisa confiar no servidor: GET /api/oficial/registro devolve o
conteúdo, a assinatura e o endereço que assinou. Qualquer carteira ou biblioteca
Ethereum recupera o assinante, e o mesmo endereço é o dono do contrato
RegistroOficial na Sepolia, onde ficam os hashes de cada canal.
"""

import json
from functools import lru_cache
from pathlib import Path

from cryptography.hazmat.primitives import hashes
from cryptography.hazmat.primitives.kdf.hkdf import HKDF
from eth_account import Account
from eth_account.messages import encode_defunct
from eth_utils import keccak

from app.core.config import obter_configuracao

ARQUIVO = Path(__file__).with_name("registro.json")


@lru_cache
def conta_oficial():
    chave = obter_configuracao().chave_privada_sepolia
    if not chave:
        # shortcut: sem carteira configurada, deriva uma do SECRET_KEY (dev e testes);
        # em produção use CHAVE_PRIVADA_SEPOLIA guardada num cofre (KMS/HSM).
        chave = HKDF(
            algorithm=hashes.SHA256(), length=32, salt=None, info=b"idtrust-oficial"
        ).derive(obter_configuracao().secret_key.encode())
    return Account.from_key(chave)


def montar_conteudo() -> dict:
    conteudo = json.loads(ARQUIVO.read_text(encoding="utf-8"))
    conteudo["carteiras"][conta_oficial().address.lower()] = (
        "Carteira oficial que assina o registro"
    )
    rp_id = obter_configuracao().webauthn_rp_id
    if rp_id not in ("localhost", *conteudo["dominios"]):
        conteudo["dominios"].append(rp_id)
    return conteudo


def serializar(conteudo: dict) -> str:
    # Forma canônica: a mesma em qualquer linguagem que for conferir a assinatura.
    return json.dumps(
        conteudo, sort_keys=True, separators=(",", ":"), ensure_ascii=False
    )


def registro_assinado() -> dict:
    conteudo = montar_conteudo()
    conta = conta_oficial()
    assinatura = conta.sign_message(encode_defunct(text=serializar(conteudo)))
    return {
        "conteudo": conteudo,
        "assinatura": "0x" + assinatura.signature.hex().removeprefix("0x"),
        "assinante": conta.address,
        "algoritmo": "EIP-191 (personal_sign) sobre JSON canônico",
    }


def assinante_de(conteudo: dict, assinatura: str) -> str | None:
    try:
        return Account.recover_message(
            encode_defunct(text=serializar(conteudo)), signature=assinatura
        )
    except Exception:  # assinatura malformada não identifica ninguém
        return None


def registro_confiavel() -> dict:
    registro = registro_assinado()
    if (
        assinante_de(registro["conteudo"], registro["assinatura"])
        != registro["assinante"]
    ):
        raise RuntimeError("Registro oficial com assinatura inválida.")
    return registro["conteudo"]


def id_onchain(tipo: str, valor: str) -> bytes:
    """Mesmo hash que o contrato guarda: keccak256("tipo:valor")."""
    return keccak(text=f"{tipo}:{valor}")
