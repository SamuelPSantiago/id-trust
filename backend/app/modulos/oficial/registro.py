"""Registro dos canais oficiais, assinado pela carteira oficial (EIP-191).

Junta os canais da própria ID Trust (registro.json) com os que cada empresa
verificada cadastrou no painel. Quem verifica não precisa confiar no servidor:
GET /api/oficial/registro devolve o conteúdo, a assinatura e o endereço que
assinou, e o mesmo endereço é o dono do contrato RegistroOficial na Sepolia,
onde ficam os hashes de cada canal.
"""

import json
from functools import lru_cache
from pathlib import Path

from cryptography.hazmat.primitives import hashes
from cryptography.hazmat.primitives.kdf.hkdf import HKDF
from eth_account import Account
from eth_account.messages import encode_defunct
from eth_utils import keccak
from sqlalchemy import select
from sqlalchemy.orm import Session

from app.core.config import obter_configuracao
from app.modulos.identidade.modelos import Identidade, StatusIdentidade
from app.modulos.oficial.modelos import CanalOficial, TipoCanal

ARQUIVO = Path(__file__).with_name("registro.json")
# Posição do enum Tipo no contrato RegistroOficial.
TIPO_CONTRATO = {
    "dominio": 0,
    "carteira": 1,
    "contrato": 2,
    "comunicado": 3,
    "perfil": 4,
}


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


def canais_idtrust() -> dict:
    """Canais da própria ID Trust: fixos, e nenhuma empresa pode cadastrá-los."""
    base = json.loads(ARQUIVO.read_text(encoding="utf-8"))
    nos = base["empresa"]
    rp_id = obter_configuracao().webauthn_rp_id
    dominios = base["dominios"] + ([rp_id] if rp_id != "localhost" else [])
    carteiras = base["carteiras"] | {
        conta_oficial().address.lower(): "Carteira que assina o registro oficial"
    }
    return {
        "dominios": {d: nos for d in dominios},
        "perfis": {p: nos for p in base["perfis"]},
        "carteiras": {c: nos | {"rotulo": r} for c, r in carteiras.items()},
        "comunicados": {c: nos | {"titulo": t} for c, t in base["comunicados"].items()},
        "contratos": base["contratos"],
    }


def chave_canal(canal: CanalOficial) -> tuple[str, str]:
    """(tipo, valor) do hash on-chain: keccak256("tipo:valor")."""
    if canal.tipo == TipoCanal.site:
        return "dominio", canal.valor
    if canal.tipo == TipoCanal.perfil:
        return "perfil", f"{canal.plataforma}:{canal.valor}"
    return canal.tipo.value, canal.valor


def montar_conteudo(sessao: Session) -> dict:
    """Canais das empresas com identidade ativa, mais os da ID Trust."""
    secoes = {"dominio": "dominios", "perfil": "perfis", "carteira": "carteiras"}
    conteudo: dict = {
        "versao": 2,
        "dominios": {},
        "perfis": {},
        "carteiras": {},
        "comunicados": {},
    }
    linhas = sessao.execute(
        select(CanalOficial, Identidade.razao_social, Identidade.cnpj)
        .join(Identidade, Identidade.id == CanalOficial.identidade_id)
        .where(Identidade.status == StatusIdentidade.ativa)
    )
    for canal, razao_social, cnpj in linhas:
        empresa = {"empresa": razao_social, "cnpj": cnpj}
        tipo, valor = chave_canal(canal)
        if tipo == "comunicado":
            conteudo["comunicados"][valor] = empresa | {"titulo": canal.titulo}
        else:
            conteudo[secoes[tipo]][valor] = empresa
    nossos = canais_idtrust()
    for secao in ("dominios", "perfis", "carteiras", "comunicados"):
        conteudo[secao] |= nossos[secao]
    conteudo["contratos"] = nossos["contratos"]
    return conteudo


def serializar(conteudo: dict) -> str:
    # Forma canônica: a mesma em qualquer linguagem que for conferir a assinatura.
    return json.dumps(
        conteudo, sort_keys=True, separators=(",", ":"), ensure_ascii=False
    )


def registro_assinado(sessao: Session) -> dict:
    conteudo = montar_conteudo(sessao)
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


def registro_confiavel(sessao: Session) -> dict:
    registro = registro_assinado(sessao)
    if (
        assinante_de(registro["conteudo"], registro["assinatura"])
        != registro["assinante"]
    ):
        raise RuntimeError("Registro oficial com assinatura inválida.")
    return registro["conteudo"]


def id_onchain(tipo: str, valor: str) -> bytes:
    """Mesmo hash que o contrato guarda: keccak256("tipo:valor")."""
    return keccak(text=f"{tipo}:{valor}")
