import re
from datetime import date, datetime
from decimal import Decimal
from typing import Annotated, Literal

from pydantic import AfterValidator, BaseModel, ConfigDict, Field

from app.core.documentos import cnpj_valido
from app.modulos.conta.esquemas import ContaEntrada
from app.modulos.integracao.modelos import DestinoWebhook


def ler_cnpj(valor: str) -> str:
    """Aceita o CNPJ com ou sem máscara, como vem de um ERP."""
    digitos = re.sub(r"\D", "", valor)
    if not cnpj_valido(digitos):
        raise ValueError("CNPJ inválido")
    return digitos


Cnpj = Annotated[str, AfterValidator(ler_cnpj)]


# --- Painel ---


class ChaveApiSaida(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    prefixo: str
    criada_em: datetime


class ChaveApiGerada(ChaveApiSaida):
    chave: str


class WebhookSaida(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    destino: DestinoWebhook
    url: str
    ultimo_envio_em: datetime | None
    ultimo_status: int | None


class WebhookEntrada(BaseModel):
    model_config = ConfigDict(str_strip_whitespace=True)

    url: str = Field(min_length=9, max_length=500)


class WebhookSalvo(WebhookSaida):
    segredo: str


class IntegracoesSaida(BaseModel):
    chave_api: ChaveApiSaida | None
    webhooks: list[WebhookSaida]


class TesteWebhookSaida(BaseModel):
    entregue: bool
    status_http: int


# --- API pública ---


class FornecedorSaida(BaseModel):
    cnpj: str
    razao_social: str
    status: str
    verificado: bool
    ativada_em: datetime | None


class BoletoEntrada(BaseModel):
    model_config = ConfigDict(str_strip_whitespace=True)

    cnpj_fornecedor: Cnpj
    linha_digitavel: str = Field(
        min_length=44,
        max_length=80,
        description="Linha digitável (47 dígitos) ou código de barras (44).",
    )
    cnpj_beneficiario: Cnpj | None = Field(
        default=None,
        description="CNPJ do beneficiário impresso no boleto ou lido no DDA.",
    )


class BoletoLido(BaseModel):
    banco: str
    valor: Decimal | None
    vencimento: date | None
    vencido: bool
    codigo_barras: str


class ConferenciasBoleto(BaseModel):
    beneficiario: Literal["confere", "diverge", "nao_informado"]
    banco: Literal["confere", "diverge", "nao_comparavel"]


class ValidacaoBoletoSaida(BaseModel):
    resultado: Literal["confere", "atencao", "diverge", "nao_verificado", "invalido"]
    fornecedor: FornecedorSaida | None
    boleto: BoletoLido | None
    conferencias: ConferenciasBoleto
    motivos: list[str]


class ContaFornecedorEntrada(BaseModel):
    cnpj_fornecedor: Cnpj
    conta: ContaEntrada


class ValidacaoContaSaida(BaseModel):
    resultado: Literal["confere", "diverge", "nao_comparavel", "nao_verificado"]
    fornecedor: FornecedorSaida | None
    motivos: list[str]
