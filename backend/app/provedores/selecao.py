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
)
from app.provedores.reais.brasilapi import ConsultaCnpjBrasilApi
from app.provedores.simulados.provedores import criar_provedores_simulados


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


FABRICAS: dict[str, Callable[[], Provedores]] = {
    "simulado": criar_provedores_simulados,
    "cnpj_real": criar_provedores_cnpj_real,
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
