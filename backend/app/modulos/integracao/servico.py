import hashlib
import hmac
import ipaddress
import json
import logging
import re
import secrets
import socket
from dataclasses import dataclass
from datetime import UTC, date, datetime
from typing import Any
from urllib.parse import urlsplit
from uuid import UUID

import httpx
from sqlalchemy import select, update
from sqlalchemy.orm import Session

from app.core.banco import SessaoLocal
from app.core.erros import ErroDominio, NaoAutenticado, NaoEncontrado, SemPermissao
from app.modulos.conta.esquemas import ChavePixEntrada, ContaEntrada
from app.modulos.conta.modelos import ContaBancaria, TipoConta
from app.modulos.identidade.modelos import Identidade, StatusIdentidade
from app.modulos.integracao.boleto import Boleto, BoletoInvalido, ler_boleto
from app.modulos.integracao.modelos import ChaveApi, DestinoWebhook, Webhook
from app.modulos.trilha.servico import registrar_evento

logger = logging.getLogger("idtrust")

PREFIXO_CHAVE = "idt_"
FONTE_API = "API de integração Id Trust"
TIMEOUT_WEBHOOK_SEGUNDOS = 5


class IdentidadeNaoAtiva(ErroDominio):
    status_http = 409
    codigo = "identidade_nao_ativa"

    def __init__(self) -> None:
        super().__init__(
            "As integrações ficam disponíveis quando a identidade da empresa "
            "estiver ativa."
        )


class UrlWebhookInvalida(ErroDominio):
    status_http = 422
    codigo = "url_webhook_invalida"


# --- Chave de API ---


def calcular_hash_chave(chave: str) -> str:
    return hashlib.sha256(chave.encode()).hexdigest()


def obter_identidade_ativa(sessao: Session, identidade_id: UUID) -> Identidade:
    identidade = sessao.get(Identidade, identidade_id)
    if identidade is None or identidade.status != StatusIdentidade.ativa:
        raise IdentidadeNaoAtiva()
    return identidade


def chave_vigente(sessao: Session, identidade_id: UUID) -> ChaveApi | None:
    return sessao.scalar(
        select(ChaveApi).where(
            ChaveApi.identidade_id == identidade_id, ChaveApi.revogada_em.is_(None)
        )
    )


def revogar_chaves(sessao: Session, identidade_id: UUID) -> None:
    sessao.execute(
        update(ChaveApi)
        .where(ChaveApi.identidade_id == identidade_id, ChaveApi.revogada_em.is_(None))
        .values(revogada_em=datetime.now(UTC))
    )


def gerar_chave(sessao: Session, identidade_id: UUID) -> ChaveApi:
    """Uma chave vigente por empresa: gerar outra revoga a anterior."""
    obter_identidade_ativa(sessao, identidade_id)
    revogar_chaves(sessao, identidade_id)
    chave = PREFIXO_CHAVE + secrets.token_urlsafe(32)
    registro = ChaveApi(
        identidade_id=identidade_id,
        prefixo=chave[:12],
        hash=calcular_hash_chave(chave),
        chave_cifrada=chave,
    )
    sessao.add(registro)
    registrar_evento(
        sessao,
        identidade_id,
        "chave_api_gerada",
        FONTE_API,
        "gerada",
        "representante",
        {"prefixo": registro.prefixo},
    )
    return registro


def autenticar_chave(sessao: Session, chave: str) -> Identidade:
    registro = sessao.scalar(
        select(ChaveApi).where(
            ChaveApi.hash == calcular_hash_chave(chave), ChaveApi.revogada_em.is_(None)
        )
    )
    if registro is None:
        raise NaoAutenticado("Chave de acesso inválida ou revogada.")
    identidade = sessao.get(Identidade, registro.identidade_id)
    if identidade is None or identidade.status != StatusIdentidade.ativa:
        raise SemPermissao("A identidade dona desta chave não está ativa.")
    return identidade


# --- Webhooks (ERP e CRM) ---


def conferir_url_publica(url: str) -> None:
    """Barra destinos na rede interna: o servidor faz o POST, e uma URL apontando
    para localhost ou metadados da nuvem viraria SSRF."""
    partes = urlsplit(url)
    if partes.scheme != "https" or not partes.hostname:
        raise UrlWebhookInvalida("Informe uma URL que comece com https://.")
    try:
        enderecos = socket.getaddrinfo(partes.hostname, partes.port or 443)
    except (socket.gaierror, UnicodeError) as erro:
        raise UrlWebhookInvalida("Não foi possível encontrar este endereço.") from erro
    for *_, endereco in enderecos:
        if not ipaddress.ip_address(str(endereco[0]).split("%")[0]).is_global:
            raise UrlWebhookInvalida("A URL precisa apontar para um endereço público.")


def salvar_webhook(
    sessao: Session, identidade_id: UUID, destino: DestinoWebhook, url: str
) -> Webhook:
    """Trocar a URL também troca o segredo."""
    conferir_url_publica(url)
    segredo = "whsec_" + secrets.token_urlsafe(24)
    webhook = sessao.scalar(
        select(Webhook).where(
            Webhook.identidade_id == identidade_id, Webhook.destino == destino
        )
    )
    if webhook is None:
        webhook = Webhook(identidade_id=identidade_id, destino=destino)
        sessao.add(webhook)
    webhook.url = url
    webhook.segredo_cifrado = segredo
    webhook.ultimo_envio_em = None
    webhook.ultimo_status = None
    sessao.flush()
    return webhook


def listar_webhooks(sessao: Session, identidade_id: UUID) -> list[Webhook]:
    return list(
        sessao.scalars(
            select(Webhook)
            .where(Webhook.identidade_id == identidade_id)
            .order_by(Webhook.destino)
        )
    )


def obter_webhook(
    sessao: Session, identidade_id: UUID, destino: DestinoWebhook
) -> Webhook:
    webhook = sessao.scalar(
        select(Webhook).where(
            Webhook.identidade_id == identidade_id, Webhook.destino == destino
        )
    )
    if webhook is None:
        raise NaoEncontrado("Nenhum webhook configurado para este destino.")
    return webhook


@dataclass(frozen=True)
class Entrega:
    webhook_id: UUID
    url: str
    segredo: str


def montar_entregas(sessao: Session, identidade_id: UUID) -> list[Entrega]:
    return [
        Entrega(w.id, w.url, w.segredo_cifrado)
        for w in listar_webhooks(sessao, identidade_id)
    ]


def assinar(segredo: str, corpo: bytes) -> str:
    return "sha256=" + hmac.new(segredo.encode(), corpo, hashlib.sha256).hexdigest()


def entregar(entrega: Entrega, evento: str, dados: dict[str, Any]) -> int:
    """Faz o POST assinado e grava o status. Nunca levanta: uma falha no ERP do
    cliente não pode derrubar a validação que já foi respondida."""
    corpo = json.dumps(
        {
            "evento": evento,
            "ocorrido_em": datetime.now(UTC).isoformat(),
            "dados": dados,
        },
        ensure_ascii=False,
        default=str,
    ).encode()
    try:
        # shortcut: a checagem de IP roda antes do POST, e um DNS que muda entre os
        # dois (rebinding) passaria; fixar o IP resolvido no transporte se virar risco.
        conferir_url_publica(entrega.url)
        resposta = httpx.post(
            entrega.url,
            content=corpo,
            headers={
                "Content-Type": "application/json",
                "X-IdTrust-Evento": evento,
                "X-IdTrust-Assinatura": assinar(entrega.segredo, corpo),
            },
            timeout=TIMEOUT_WEBHOOK_SEGUNDOS,
            follow_redirects=False,
        )
        status = resposta.status_code
    except (httpx.HTTPError, UrlWebhookInvalida) as erro:
        logger.warning("Webhook %s falhou: %s", entrega.webhook_id, erro)
        status = 0
    # shortcut: sem fila nem nova tentativa; o status fica no painel. Pôr numa fila
    # com retry quando algum cliente depender do webhook para fechar pagamento.
    with SessaoLocal() as sessao, sessao.begin():
        sessao.execute(
            update(Webhook)
            .where(Webhook.id == entrega.webhook_id)
            .values(ultimo_envio_em=datetime.now(UTC), ultimo_status=status)
        )
    return status


def entregar_a_todos(
    entregas: list[Entrega], evento: str, dados: dict[str, Any]
) -> None:
    for entrega in entregas:
        entregar(entrega, evento, dados)


# --- Validações ---


def descrever_fornecedor(fornecedor: Identidade) -> dict[str, Any]:
    return {
        "cnpj": fornecedor.cnpj,
        "razao_social": fornecedor.razao_social,
        "status": fornecedor.status.value,
        "verificado": fornecedor.status == StatusIdentidade.ativa,
        "ativada_em": fornecedor.ativada_em,
    }


def buscar_fornecedor(sessao: Session, cnpj: str) -> Identidade | None:
    return sessao.scalar(select(Identidade).where(Identidade.cnpj == cnpj))


def conta_verificada(sessao: Session, fornecedor: Identidade) -> ContaBancaria | None:
    if fornecedor.status != StatusIdentidade.ativa or not fornecedor.conta_vigente_id:
        return None
    return sessao.get(ContaBancaria, fornecedor.conta_vigente_id)


def registrar_validacao(
    sessao: Session,
    consultante: Identidade | None,
    tipo: str,
    resultado: str,
    cnpj_fornecedor: str,
) -> None:
    # Sem consultante é a tela Validar do painel, que não guarda histórico.
    if consultante is None:
        return
    registrar_evento(
        sessao,
        consultante.id,
        tipo,
        FONTE_API,
        resultado,
        "api",
        {"cnpj_fornecedor": cnpj_fornecedor},
    )


def descrever_boleto(boleto: Boleto, hoje: date) -> dict[str, Any]:
    return {
        "banco": boleto.banco,
        "valor": boleto.valor,
        "vencimento": boleto.vencimento,
        "vencido": boleto.vencimento is not None and boleto.vencimento < hoje,
        "codigo_barras": boleto.codigo_barras,
    }


def validar_boleto(
    sessao: Session,
    consultante: Identidade | None,
    cnpj_fornecedor: str,
    linha_digitavel: str,
    cnpj_beneficiario: str | None,
    hoje: date,
) -> dict[str, Any]:
    """Resultado, do mais grave ao mais leve: invalido (boleto mal formado),
    nao_verificado (fornecedor sem identidade ativa), diverge (beneficiário é outro
    CNPJ: o golpe do boleto adulterado), atencao (banco emissor diferente do banco
    da conta verificada) e confere."""
    fornecedor = buscar_fornecedor(sessao, cnpj_fornecedor)
    saida: dict[str, Any] = {
        "fornecedor": descrever_fornecedor(fornecedor) if fornecedor else None,
        "boleto": None,
        "conferencias": {"beneficiario": "nao_informado", "banco": "nao_comparavel"},
        "motivos": [],
    }
    try:
        boleto = ler_boleto(linha_digitavel, hoje)
    except BoletoInvalido as erro:
        saida.update(resultado="invalido", motivos=[str(erro)])
        registrar_validacao(
            sessao, consultante, "validacao_boleto", "invalido", cnpj_fornecedor
        )
        return saida
    saida["boleto"] = descrever_boleto(boleto, hoje)
    motivos: list[str] = saida["motivos"]
    conferencias = saida["conferencias"]

    if cnpj_beneficiario is not None:
        confere = cnpj_beneficiario == cnpj_fornecedor
        conferencias["beneficiario"] = "confere" if confere else "diverge"
        if not confere:
            motivos.append(
                "O CNPJ do beneficiário do boleto não é o do fornecedor. "
                "Não pague antes de confirmar com ele por outro canal."
            )

    conta = conta_verificada(sessao, fornecedor) if fornecedor else None
    if conta is not None and conta.tipo == TipoConta.conta:
        banco_conta = json.loads(conta.dados_cifrados)["banco"]
        conferencias["banco"] = "confere" if banco_conta == boleto.banco else "diverge"
        if banco_conta != boleto.banco:
            motivos.append(
                "O boleto foi emitido por um banco diferente do da conta verificada "
                "do fornecedor."
            )

    if fornecedor is None or fornecedor.status != StatusIdentidade.ativa:
        resultado = "nao_verificado"
        motivos.insert(0, "Este fornecedor não tem identidade verificada no Id Trust.")
    elif conferencias["beneficiario"] == "diverge":
        resultado = "diverge"
    elif conferencias["banco"] == "diverge":
        resultado = "atencao"
    else:
        resultado = "confere"
    saida["resultado"] = resultado
    registrar_validacao(
        sessao, consultante, "validacao_boleto", resultado, cnpj_fornecedor
    )
    return saida


def normalizar_conta(dados: dict[str, str]) -> tuple[str, str, str]:
    numero = re.sub(r"[^0-9X]", "", dados["numero"].upper()).lstrip("0")
    return dados["banco"], dados["agencia"].lstrip("0"), numero


def normalizar_chave_pix(chave: str) -> str:
    chave = chave.strip().lower()
    return chave if "@" in chave else re.sub(r"[^0-9a-z]", "", chave)


def validar_conta(
    sessao: Session,
    consultante: Identidade | None,
    cnpj_fornecedor: str,
    informada: ContaEntrada,
) -> dict[str, Any]:
    """Confere a conta ou chave Pix que o fornecedor informou (na nota, no e-mail)
    com a conta verificada. A resposta nunca devolve a conta verificada."""
    fornecedor = buscar_fornecedor(sessao, cnpj_fornecedor)
    conta = conta_verificada(sessao, fornecedor) if fornecedor else None
    if conta is None:
        resultado = "nao_verificado"
        motivo = "Este fornecedor não tem conta verificada no Id Trust."
    elif conta.tipo.value != informada.tipo:
        resultado = "nao_comparavel"
        motivo = (
            "O fornecedor verificou uma chave Pix, e foi informada uma conta "
            "(ou o contrário). Peça o mesmo tipo de dado para comparar."
        )
    else:
        verificada = json.loads(conta.dados_cifrados)
        if isinstance(informada, ChavePixEntrada):
            confere = normalizar_chave_pix(verificada["chave"]) == normalizar_chave_pix(
                informada.chave
            )
        else:
            confere = normalizar_conta(verificada) == normalizar_conta(
                informada.model_dump()
            )
        resultado = "confere" if confere else "diverge"
        motivo = (
            "Os dados batem com a conta verificada do fornecedor."
            if confere
            else "Os dados não batem com a conta verificada do fornecedor. "
            "Não pague antes de confirmar com ele por outro canal."
        )
    registrar_validacao(
        sessao, consultante, "validacao_conta", resultado, cnpj_fornecedor
    )
    return {
        "resultado": resultado,
        "fornecedor": descrever_fornecedor(fornecedor) if fornecedor else None,
        "motivos": [motivo],
    }
