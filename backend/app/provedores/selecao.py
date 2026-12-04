from collections.abc import Callable
from dataclasses import replace
from functools import lru_cache

from app.core.config import obter_configuracao
from app.provedores.interfaces import (
    ConsultaCnpj,
    DadosEmpresa,
    ProvaDeVida,
    Provedores,
    TitularidadeConta,
    TransacaoProvaDeVida,
)
from app.provedores.reais.brasilapi import ConsultaCnpjBrasilApi
from app.provedores.reais.didit import ProvaDeVidaDidit
from app.provedores.simulados.cenarios import PROVA_DE_VIDA_AUTORIZADA
from app.provedores.simulados.provedores import (
    ProvaDeVidaSimulada,
    criar_provedores_simulados,
)


class ConsultaCnpjEmCadeia:
    def __init__(self, consultas: tuple[ConsultaCnpj, ...]):
        self.consultas = consultas

    def consultar(self, cnpj: str) -> DadosEmpresa | None:
        for consulta in self.consultas:
            dados = consulta.consultar(cnpj)
            if dados is not None:
                return dados
        return None


def criar_provedores_cnpj_real() -> Provedores:
    simulados = criar_provedores_simulados()
    # O simulado vem primeiro para os CNPJs do seed nunca irem à rede
    return replace(
        simulados,
        consulta_cnpj=ConsultaCnpjEmCadeia(
            (simulados.consulta_cnpj, ConsultaCnpjBrasilApi())
        ),
    )


class ProvaDeVidaComSeed:
    """Os CPFs aprovados do seed ficam no simulado; o resto vai ao provedor real."""

    def __init__(self, simulada: ProvaDeVidaSimulada, real: ProvaDeVida):
        self.simulada = simulada
        self.real = real

    def iniciar(self, cpf: str, motivo: str) -> TransacaoProvaDeVida:
        alvo = self.simulada if cpf in PROVA_DE_VIDA_AUTORIZADA else self.real
        return alvo.iniciar(cpf, motivo)

    def consultar(self, transacao_id: str) -> TransacaoProvaDeVida | None:
        if transacao_id in ProvaDeVidaSimulada.CPF_POR_TRANSACAO:
            return self.simulada.consultar(transacao_id)
        return self.real.consultar(transacao_id)


def criar_provedores_didit() -> Provedores:
    configuracao = obter_configuracao()
    if not (configuracao.didit_api_key and configuracao.didit_workflow_id):
        raise ProvedoresNaoConfigurados(
            "PROVEDORES=didit exige DIDIT_API_KEY e DIDIT_WORKFLOW_ID."
        )
    didit = ProvaDeVidaDidit(
        configuracao.didit_api_key,
        configuracao.didit_workflow_id,
        configuracao.didit_callback_url,
    )
    return replace(
        criar_provedores_cnpj_real(),
        prova_de_vida=ProvaDeVidaComSeed(ProvaDeVidaSimulada(), didit),
    )


FABRICAS: dict[str, Callable[[], Provedores]] = {
    "simulado": criar_provedores_simulados,
    "cnpj_real": criar_provedores_cnpj_real,
    "didit": criar_provedores_didit,
}


class ProvedoresNaoConfigurados(RuntimeError):
    pass


@lru_cache
def obter_provedores() -> Provedores:
    nome = obter_configuracao().provedores
    fabrica = FABRICAS.get(nome)
    if fabrica is None:
        raise ProvedoresNaoConfigurados(
            f"PROVEDORES={nome!r} não tem implementação. "
            f"Valores aceitos: {', '.join(sorted(FABRICAS))}."
        )
    return fabrica()


def obter_consulta_cnpj() -> ConsultaCnpj:
    return obter_provedores().consulta_cnpj


def obter_prova_de_vida() -> ProvaDeVida:
    return obter_provedores().prova_de_vida


def obter_titularidade() -> TitularidadeConta:
    return obter_provedores().titularidade
