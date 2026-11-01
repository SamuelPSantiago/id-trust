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


def ler_entrada_dict(payload: dict[str, Any], fonte: str) -> TitularConta:
    dono = payload["Owner"]
    return TitularConta(documento=dono["TaxIdNumber"], nome=dono["Name"], fonte=fonte)
