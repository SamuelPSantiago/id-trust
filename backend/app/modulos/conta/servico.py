import json
from dataclasses import dataclass
from uuid import UUID

from sqlalchemy import func, select
from sqlalchemy.orm import Session

from app.modulos.conta.esquemas import ChavePixEntrada, ContaEntrada
from app.modulos.conta.modelos import ContaBancaria, TipoConta
from app.provedores.interfaces import ChavePix, ContaInformada, TitularidadeConta

FONTE_SEM_TITULAR = "Titularidade da conta: titular não encontrado"


@dataclass(frozen=True)
class ResultadoTitularidade:
    conta_id: UUID
    versao: int
    tipo: TipoConta
    aprovada: bool
    fonte: str


def registrar_conta_inicial(
    sessao: Session,
    identidade_id: UUID,
    cnpj: str,
    dados: ContaEntrada,
    titularidade: TitularidadeConta,
) -> ResultadoTitularidade:
    conta: ChavePix | ContaInformada
    if isinstance(dados, ChavePixEntrada):
        conta = ChavePix(dados.chave)
    else:
        conta = ContaInformada(dados.banco, dados.agencia, dados.numero)
    titular = titularidade.consultar(conta)
    # Uma nova tentativa depois de uma conta reprovada grava a versão seguinte.
    versao = (
        sessao.scalar(
            select(func.max(ContaBancaria.versao)).where(
                ContaBancaria.identidade_id == identidade_id
            )
        )
        or 0
    ) + 1
    registro = ContaBancaria(
        identidade_id=identidade_id,
        versao=versao,
        tipo=TipoConta(dados.tipo),
        dados_cifrados=json.dumps(dados.model_dump(exclude={"tipo"})),
        titular_documento=titular.documento if titular is not None else None,
    )
    sessao.add(registro)
    sessao.flush()
    return ResultadoTitularidade(
        conta_id=registro.id,
        versao=registro.versao,
        tipo=registro.tipo,
        aprovada=titular is not None and titular.documento == cnpj,
        fonte=titular.fonte if titular is not None else FONTE_SEM_TITULAR,
    )
