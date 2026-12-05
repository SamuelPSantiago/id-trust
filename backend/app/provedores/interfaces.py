from dataclasses import dataclass
from datetime import datetime
from enum import StrEnum
from typing import Protocol

from app.core.erros import ErroDominio


class SituacaoCadastral(StrEnum):
    nula = "nula"
    ativa = "ativa"
    suspensa = "suspensa"
    inapta = "inapta"
    baixada = "baixada"


@dataclass(frozen=True)
class SocioQsa:
    nome: str
    cpf_mascarado: str | None  # None para sócio pessoa jurídica


@dataclass(frozen=True)
class DadosEmpresa:
    cnpj: str
    razao_social: str
    situacao: SituacaoCadastral
    qsa: tuple[SocioQsa, ...]
    fonte: str


class ConsultaCnpjIndisponivel(ErroDominio):
    status_http = 503
    codigo = "consulta_cnpj_indisponivel"


class ConsultaCnpj(Protocol):
    # None quando o CNPJ não existe; ConsultaCnpjIndisponivel quando a fonte falha
    def consultar(self, cnpj: str) -> DadosEmpresa | None: ...


class StatusProvaDeVida(StrEnum):
    autorizada = "autorizada"
    pendente = "pendente"
    negada = "negada"
    cancelada = "cancelada"


@dataclass(frozen=True)
class TransacaoProvaDeVida:
    id: str
    status: StatusProvaDeVida
    respondida_em: datetime | None
    fonte: str
    url: str | None = None  # onde o representante faz a prova, enquanto não começou


class ProvaDeVidaIndisponivel(ErroDominio):
    status_http = 503
    codigo = "prova_de_vida_indisponivel"


class ProvaDeVida(Protocol):
    def iniciar(self, cpf: str, motivo: str) -> TransacaoProvaDeVida: ...

    def consultar(self, transacao_id: str) -> TransacaoProvaDeVida | None: ...


@dataclass(frozen=True)
class ChavePix:
    chave: str


@dataclass(frozen=True)
class ContaInformada:
    banco: str  # código COMPE, 3 dígitos
    agencia: str
    numero: str  # com ou sem dígito e hífen


@dataclass(frozen=True)
class TitularConta:
    documento: str  # CNPJ ou CPF do titular, só dígitos
    nome: str
    fonte: str


class TitularidadeConta(Protocol):
    def consultar(self, conta: ChavePix | ContaInformada) -> TitularConta | None: ...


@dataclass(frozen=True)
class Provedores:
    consulta_cnpj: ConsultaCnpj
    prova_de_vida: ProvaDeVida
    titularidade: TitularidadeConta
