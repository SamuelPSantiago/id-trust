from collections.abc import Callable
from functools import lru_cache

from app.core.config import obter_configuracao
from app.provedores.interfaces import (
    ConsultaCnpj,
    ProvaDeVida,
    Provedores,
    TitularidadeConta,
)
from app.provedores.simulados.provedores import criar_provedores_simulados

FABRICAS: dict[str, Callable[[], Provedores]] = {
    "simulado": criar_provedores_simulados,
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
