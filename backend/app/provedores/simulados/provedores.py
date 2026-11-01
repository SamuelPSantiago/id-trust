import re
from datetime import UTC, datetime, timedelta
from typing import Any
from uuid import NAMESPACE_URL, UUID, uuid5

from app.provedores.formatos import (
    ler_cnpj_brasilapi,
    ler_entrada_dict,
    ler_transacao_govbr,
)
from app.provedores.interfaces import (
    ChavePix,
    ContaInformada,
    DadosEmpresa,
    Provedores,
    TitularConta,
    TransacaoProvaDeVida,
)
from app.provedores.simulados.cenarios import (
    CHAVES_PIX,
    CONTAS,
    EMPRESAS,
    PROVA_DE_VIDA_AUTORIZADA,
)

FONTE_CNPJ = "Receita Federal: situação cadastral e QSA (simulado)"
FONTE_PROVA_DE_VIDA = "gov.br prova de vida (simulado)"
FONTE_TITULARIDADE = "DICT/PSP: titularidade da conta (simulado)"
MOTIVO_PADRAO = "Prova de vida do representante"


def calcular_id_transacao(cpf: str) -> str:
    return str(uuid5(NAMESPACE_URL, f"idtrust-prova-de-vida:{cpf}"))


def montar_transacao_govbr(
    transacao_id: str, cpf: str | None, motivo: str, autorizada: bool
) -> dict[str, Any]:
    agora = datetime.now(UTC)
    payload: dict[str, Any] = {
        "id": transacao_id,
        "tipo": "B",
        "solicitante": {
            "cnpj": "00.000.000/0000-00",
            "nome": "ID TRUST",
            "servico": "Prova de vida do representante",
        },
        "cpf": cpf,
        "motivo": motivo,
        "criado_em": agora.isoformat(),
        "categoria": "PV",
        "selogovbr": "ouro",
        "expiracao_em": (agora + timedelta(days=1)).isoformat(),
    }
    if autorizada:
        payload["resposta"] = {"autorizado": True, "data": agora.isoformat()}
    return payload


class ConsultaCnpjSimulada:
    def consultar(self, cnpj: str) -> DadosEmpresa | None:
        payload = EMPRESAS.get(cnpj)
        if payload is None:
            return None
        return ler_cnpj_brasilapi(payload, FONTE_CNPJ)


class ProvaDeVidaSimulada:
    CPF_POR_TRANSACAO = {
        calcular_id_transacao(cpf): cpf for cpf in PROVA_DE_VIDA_AUTORIZADA
    }

    def iniciar(self, cpf: str, motivo: str) -> TransacaoProvaDeVida:
        payload = montar_transacao_govbr(
            calcular_id_transacao(cpf), cpf, motivo, cpf in PROVA_DE_VIDA_AUTORIZADA
        )
        return ler_transacao_govbr(payload, FONTE_PROVA_DE_VIDA)

    def consultar(self, transacao_id: str) -> TransacaoProvaDeVida | None:
        try:
            transacao_id = str(UUID(transacao_id))
        except ValueError:
            return None
        cpf = self.CPF_POR_TRANSACAO.get(transacao_id)
        payload = montar_transacao_govbr(
            transacao_id, cpf, MOTIVO_PADRAO, cpf is not None
        )
        return ler_transacao_govbr(payload, FONTE_PROVA_DE_VIDA)


def somente_digitos(valor: str) -> str:
    return re.sub(r"\D", "", valor)


class TitularidadeContaSimulada:
    def consultar(self, conta: ChavePix | ContaInformada) -> TitularConta | None:
        if isinstance(conta, ChavePix):
            payload = CHAVES_PIX.get(conta.chave.strip().lower())
        else:
            payload = CONTAS.get(
                (
                    somente_digitos(conta.banco),
                    somente_digitos(conta.agencia),
                    somente_digitos(conta.numero),
                )
            )
        if payload is None:
            return None
        return ler_entrada_dict(payload, FONTE_TITULARIDADE)


def criar_provedores_simulados() -> Provedores:
    return Provedores(
        consulta_cnpj=ConsultaCnpjSimulada(),
        prova_de_vida=ProvaDeVidaSimulada(),
        titularidade=TitularidadeContaSimulada(),
    )
