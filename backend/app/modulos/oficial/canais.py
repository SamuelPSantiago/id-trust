"""Canais oficiais que cada empresa verificada cadastra no painel.

Cada canal vira um hash no RegistroOficial (Sepolia) e entra no registro
assinado. Quem confere vê de qual empresa ele é, com o CNPJ verificado.
"""

import re
import secrets
from urllib.parse import urlsplit
from uuid import UUID

from sqlalchemy import select
from sqlalchemy.orm import Session

from app.core.erros import ErroDominio, NaoEncontrado
from app.modulos.oficial import rede
from app.modulos.oficial.modelos import CanalOficial, PlataformaPerfil, TipoCanal
from app.modulos.oficial.registro import (
    TIPO_CONTRATO,
    canais_idtrust,
    chave_canal,
    id_onchain,
)

RE_DOMINIO = re.compile(r"^[a-z0-9-]+(\.[a-z0-9-]+)+$")
RE_PERFIL = re.compile(r"^[a-z0-9._-]{1,50}$")
RE_CARTEIRA = re.compile(r"^0x[0-9a-f]{40}$")
RE_CODIGO = re.compile(r"^IDT-[0-9A-Z]{4}-[0-9A-Z]{4}$")
# Sem 0/O e 1/I, que se confundem ao ditar o código.
ALFABETO_CODIGO = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789"
ENCURTADORES = {
    "bit.ly",
    "tinyurl.com",
    "cutt.ly",
    "encurtador.com.br",
    "t.co",
    "is.gd",
}
PLATAFORMA_POR_HOST = {
    "instagram.com": "instagram",
    "x.com": "x",
    "twitter.com": "x",
    "linkedin.com": "linkedin",
    "tiktok.com": "tiktok",
    "facebook.com": "facebook",
    "youtube.com": "youtube",
}
SECAO = {
    TipoCanal.site: "dominios",
    TipoCanal.perfil: "perfis",
    TipoCanal.carteira: "carteiras",
    TipoCanal.comunicado: "comunicados",
}


class CanalInvalido(ErroDominio):
    status_http = 422
    codigo = "canal_invalido"


class CanalJaCadastrado(ErroDominio):
    status_http = 409
    codigo = "canal_ja_cadastrado"


def normalizar_dominio(valor: str) -> str:
    texto = valor.strip().lower()
    try:
        host = urlsplit(texto if "://" in texto else "https://" + texto).hostname
    except ValueError:
        host = None
    host = (host or "").rstrip(".").removeprefix("www.")
    # Encurtador ou rede social cadastrados tornariam "oficial" o link de qualquer um.
    if (
        not RE_DOMINIO.match(host)
        or "xn--" in host
        or host.rsplit(".", 1)[-1].isdigit()
        or host in ENCURTADORES
        or host in PLATAFORMA_POR_HOST
    ):
        raise CanalInvalido("Informe o domínio do site, como suaempresa.com.br.")
    return host


def normalizar_perfil(plataforma: str | None, valor: str) -> tuple[str, str]:
    """Aceita @perfil, perfil ou o link do perfil; devolve (plataforma, perfil)."""
    texto = valor.strip().lower()
    if "/" in texto:
        try:
            partes = urlsplit(texto if "://" in texto else "https://" + texto)
        except ValueError:
            raise CanalInvalido("Não consegui ler o link do perfil.") from None
        host = (partes.hostname or "").removeprefix("www.").removeprefix("m.")
        plataforma = PLATAFORMA_POR_HOST.get(host, plataforma)
        trechos = [p for p in partes.path.split("/") if p not in ("", "in", "company")]
        texto = trechos[0] if trechos else ""
    perfil = texto.removeprefix("@")
    if plataforma not in PlataformaPerfil.__members__:
        raise CanalInvalido("Escolha a rede social do perfil.")
    if not RE_PERFIL.match(perfil):
        raise CanalInvalido("Informe o @ do perfil, como @suaempresa.")
    return plataforma, perfil


def normalizar_carteira(valor: str) -> str:
    endereco = valor.strip().lower()
    if not RE_CARTEIRA.match(endereco):
        raise CanalInvalido("Endereço de carteira inválido: 0x seguido de 40 dígitos.")
    return endereco


def normalizar_codigo(valor: str) -> str:
    return valor.strip().upper().replace(" ", "")


def em_uso(
    sessao: Session, tipo: TipoCanal, chave: str, ignorar: UUID | None = None
) -> bool:
    """Já é de alguém (ID Trust ou outra empresa)? Domínio conta com subdomínios."""
    nossos = canais_idtrust()
    existentes = list(nossos[SECAO[tipo]])
    if tipo == TipoCanal.carteira:
        existentes += list(nossos["contratos"])
    consulta = select(CanalOficial).where(CanalOficial.tipo == tipo)
    if ignorar:
        consulta = consulta.where(CanalOficial.id != ignorar)
    existentes += [chave_canal(c)[1] for c in sessao.scalars(consulta)]
    if tipo == TipoCanal.site:
        return any(
            chave == d or chave.endswith("." + d) or d.endswith("." + chave)
            for d in existentes
        )
    return chave in existentes


def novo_codigo(sessao: Session) -> str:
    while True:
        sorteio = "".join(secrets.choice(ALFABETO_CODIGO) for _ in range(8))
        codigo = f"IDT-{sorteio[:4]}-{sorteio[4:]}"
        if not em_uso(sessao, TipoCanal.comunicado, codigo):
            return codigo


def gravar_onchain(canal: CanalOficial) -> str | None:
    tipo, valor = chave_canal(canal)
    return rede.registrar_onchain(id_onchain(tipo, valor), TIPO_CONTRATO[tipo])


def revogar_onchain(canal: CanalOficial) -> None:
    rede.revogar_onchain(id_onchain(*chave_canal(canal)))


def preparar(tipo: TipoCanal, plataforma: str | None, valor: str) -> tuple[str, str]:
    """(plataforma, valor) já normalizados para site, perfil e carteira."""
    if tipo == TipoCanal.site:
        return "", normalizar_dominio(valor)
    if tipo == TipoCanal.perfil:
        return normalizar_perfil(plataforma, valor)
    return "", normalizar_carteira(valor)


def exigir_titulo(titulo: str | None) -> str:
    if not titulo or not titulo.strip():
        raise CanalInvalido("Diga do que trata o comunicado.")
    return titulo.strip()


def listar(sessao: Session, identidade_id: UUID) -> list[CanalOficial]:
    return list(
        sessao.scalars(
            select(CanalOficial)
            .where(CanalOficial.identidade_id == identidade_id)
            .order_by(CanalOficial.tipo, CanalOficial.criado_em)
        )
    )


def obter(sessao: Session, identidade_id: UUID, canal_id: UUID) -> CanalOficial:
    canal = sessao.get(CanalOficial, canal_id)
    if canal is None or canal.identidade_id != identidade_id:
        raise NaoEncontrado("Canal não encontrado.")
    return canal


def adicionar(
    sessao: Session,
    identidade_id: UUID,
    tipo: TipoCanal,
    plataforma: str | None,
    valor: str,
    titulo: str | None,
) -> CanalOficial:
    if tipo == TipoCanal.comunicado:
        # O código é nosso: a empresa não escolhe, para ninguém forjar um parecido.
        canal = CanalOficial(
            tipo=tipo,
            plataforma="",
            valor=novo_codigo(sessao),
            titulo=exigir_titulo(titulo),
        )
    else:
        plataforma, valor = preparar(tipo, plataforma, valor)
        canal = CanalOficial(tipo=tipo, plataforma=plataforma, valor=valor)
        if em_uso(sessao, tipo, chave_canal(canal)[1]):
            raise CanalJaCadastrado("Este canal já está cadastrado como oficial.")
    canal.identidade_id = identidade_id
    sessao.add(canal)
    sessao.flush()
    canal.tx_registro = gravar_onchain(canal)
    return canal


def editar(
    sessao: Session,
    identidade_id: UUID,
    canal_id: UUID,
    plataforma: str | None,
    valor: str,
    titulo: str | None,
) -> CanalOficial:
    canal = obter(sessao, identidade_id, canal_id)
    if canal.tipo == TipoCanal.comunicado:
        # O código já foi divulgado: só o assunto muda.
        canal.titulo = exigir_titulo(titulo)
        return canal
    plataforma, valor = preparar(canal.tipo, plataforma, valor)
    if (plataforma, valor) == (canal.plataforma, canal.valor):
        return canal
    novo = CanalOficial(tipo=canal.tipo, plataforma=plataforma, valor=valor)
    if em_uso(sessao, canal.tipo, chave_canal(novo)[1], ignorar=canal.id):
        raise CanalJaCadastrado("Este canal já está cadastrado como oficial.")
    revogar_onchain(canal)
    canal.plataforma, canal.valor = plataforma, valor
    sessao.flush()
    canal.tx_registro = gravar_onchain(canal)
    return canal


def remover(sessao: Session, identidade_id: UUID, canal_id: UUID) -> None:
    canal = obter(sessao, identidade_id, canal_id)
    revogar_onchain(canal)
    sessao.delete(canal)
    sessao.flush()
