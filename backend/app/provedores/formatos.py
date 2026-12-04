import re
from collections.abc import Iterator
from datetime import UTC, datetime
from typing import Any

from app.provedores.interfaces import (
    DadosEmpresa,
    SituacaoCadastral,
    SocioQsa,
    StatusProvaDeVida,
    TitularConta,
    TransacaoProvaDeVida,
)

SOCIO_PESSOA_FISICA = 2


def mascarar_cpf_receita(cpf: str) -> str:
    return "***" + cpf[3:9] + "**"


def ler_data(valor: str) -> datetime:
    data = datetime.fromisoformat(valor)
    if data.tzinfo is None:
        data = data.replace(tzinfo=UTC)
    return data.astimezone(UTC)


def ler_cnpj_brasilapi(payload: dict[str, Any], fonte: str) -> DadosEmpresa:
    qsa = tuple(
        SocioQsa(
            nome=socio["nome_socio"],
            cpf_mascarado=(
                socio["cnpj_cpf_do_socio"]
                if socio["identificador_de_socio"] == SOCIO_PESSOA_FISICA
                else None
            ),
        )
        for socio in payload.get("qsa") or []
    )
    return DadosEmpresa(
        cnpj=payload["cnpj"],
        razao_social=payload["razao_social"],
        situacao=SituacaoCadastral(payload["descricao_situacao_cadastral"].lower()),
        qsa=qsa,
        fonte=fonte,
    )


def ler_transacao_govbr(payload: dict[str, Any], fonte: str) -> TransacaoProvaDeVida:
    cancelamento = payload.get("cancelamento")
    resposta = payload.get("resposta")
    if cancelamento:
        status = StatusProvaDeVida.cancelada
        respondida_em = ler_data(cancelamento["cancelada_em"])
    elif resposta:
        status = (
            StatusProvaDeVida.autorizada
            if resposta["autorizado"]
            else StatusProvaDeVida.negada
        )
        respondida_em = ler_data(resposta["data"])
    else:
        status = StatusProvaDeVida.pendente
        respondida_em = None
    return TransacaoProvaDeVida(
        id=payload["id"], status=status, respondida_em=respondida_em, fonte=fonte
    )


# Status da sessão no Didit, comparados em minúsculas (a API varia a caixa)
DIDIT_AGUARDANDO_USUARIO = {
    "not started",
    "in progress",
    "resubmitted",
    "awaiting user",
}
DIDIT_NEGADA = {"declined", "kyc expired"}
DIDIT_CANCELADA = {"expired", "abandoned"}


def textos(valor: Any) -> Iterator[str]:
    if isinstance(valor, dict):
        for item in valor.values():
            yield from textos(item)
    elif isinstance(valor, list):
        for item in valor:
            yield from textos(item)
    elif isinstance(valor, str):
        yield valor


def documento_tem_cpf(sessao: dict[str, Any], cpf: str) -> bool:
    # shortcut: procura o CPF em qualquer campo do documento lido, porque a doc do
    # Didit não fixa o campo da CNH/RG; trocar pelo campo exato visto no sandbox
    return any(
        re.sub(r"\D", "", texto) == cpf
        for texto in textos(sessao.get("id_verifications") or [])
    )


def ler_sessao_didit(sessao: dict[str, Any], fonte: str) -> TransacaoProvaDeVida:
    """Lê tanto a resposta da criação quanto a decisão da sessão. Aprovada só
    conta se o documento lido trouxer o CPF esperado do representante."""
    status_didit = str(sessao.get("status", "")).lower()
    esperado = sessao.get("expected_details") or {}
    cpf = re.sub(r"\D", "", str(esperado.get("identification_number") or ""))
    url = None
    if status_didit == "approved":
        status = (
            StatusProvaDeVida.autorizada
            if cpf and documento_tem_cpf(sessao, cpf)
            else StatusProvaDeVida.negada
        )
    elif status_didit in DIDIT_NEGADA:
        status = StatusProvaDeVida.negada
    elif status_didit in DIDIT_CANCELADA:
        status = StatusProvaDeVida.cancelada
    else:  # In Review e afins: o Didit ainda decide
        status = StatusProvaDeVida.pendente
        if status_didit in DIDIT_AGUARDANDO_USUARIO:
            url = sessao.get("url") or sessao.get("session_url")
    return TransacaoProvaDeVida(
        id=str(sessao["session_id"]),
        status=status,
        respondida_em=(
            None if status == StatusProvaDeVida.pendente else datetime.now(UTC)
        ),
        fonte=fonte,
        url=url,
    )


def ler_entrada_dict(payload: dict[str, Any], fonte: str) -> TitularConta:
    dono = payload["Owner"]
    return TitularConta(documento=dono["TaxIdNumber"], nome=dono["Name"], fonte=fonte)
