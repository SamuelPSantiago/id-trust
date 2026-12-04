import re
from datetime import datetime
from typing import Self
from uuid import UUID

from pydantic import (
    BaseModel,
    ConfigDict,
    EmailStr,
    Field,
    TypeAdapter,
    ValidationError,
    ValidationInfo,
    field_validator,
)

from app.core.documentos import cnpj_valido, cpf_valido
from app.modulos.identidade.modelos import (
    CamadaVerificacao,
    Identidade,
    ResultadoVerificacao,
    StatusIdentidade,
    TipoCanal,
    Verificacao,
)

VALIDADOR_EMAIL = TypeAdapter(EmailStr)


class IdentidadeEntrada(BaseModel):
    model_config = ConfigDict(str_strip_whitespace=True)

    cnpj: str
    nome: str = Field(min_length=1, max_length=200)
    cpf: str
    email: str = Field(max_length=254)
    canal_tipo: TipoCanal
    canal_destino: str

    @field_validator("cnpj")
    @classmethod
    def validar_cnpj(cls, valor: str) -> str:
        if not cnpj_valido(valor):
            raise ValueError("CNPJ inválido")
        return valor

    @field_validator("cpf")
    @classmethod
    def validar_cpf(cls, valor: str) -> str:
        if not cpf_valido(valor):
            raise ValueError("CPF inválido")
        return valor

    @field_validator("email")
    @classmethod
    def validar_email(cls, valor: str) -> str:
        # A mensagem do EmailStr pode repetir trechos do valor enviado.
        try:
            return VALIDADOR_EMAIL.validate_python(valor).lower()
        except ValidationError as erro:
            raise ValueError("E-mail inválido") from erro

    # Validador de campo, e não de modelo, para o erro sair com o campo
    # canal_destino; canal_tipo vem antes na declaração e já está em info.data.
    @field_validator("canal_destino")
    @classmethod
    def validar_canal_destino(cls, valor: str, info: ValidationInfo) -> str:
        canal_tipo = info.data.get("canal_tipo")
        if canal_tipo is None:
            return valor
        if canal_tipo == TipoCanal.email:
            try:
                destino = VALIDADOR_EMAIL.validate_python(valor).lower()
            except ValidationError as erro:
                raise ValueError("Destino do canal inválido") from erro
            if len(destino) > 254:
                raise ValueError("Destino do canal inválido")
            return destino
        destino = re.sub(r"[^0-9]", "", valor)
        if len(destino) not in (10, 11):
            raise ValueError("Destino do canal inválido")
        return destino


class CadastroIdentidadeSaida(BaseModel):
    id: UUID
    cnpj: str
    razao_social: str
    status: StatusIdentidade
    canal_tipo: TipoCanal
    canal_destino: str
    canal_confirmado: bool
    tem_fator: bool

    @classmethod
    def de_identidade(cls, identidade: Identidade, tem_fator: bool) -> Self:
        return cls(
            tem_fator=tem_fator,
            id=identidade.id,
            cnpj=identidade.cnpj,
            razao_social=identidade.razao_social,
            status=identidade.status,
            canal_tipo=identidade.canal_tipo,
            canal_destino=identidade.canal_original,
            canal_confirmado=identidade.canal_confirmado_em is not None,
        )


class CodigoEntrada(BaseModel):
    codigo: str = Field(pattern=r"^[0-9]{6}$")


class ConfirmacaoCanalSaida(BaseModel):
    confirmado: bool
    motivo: str | None
    tentativas_restantes: int | None
    identidade: CadastroIdentidadeSaida


class CamadaSaida(BaseModel):
    camada: CamadaVerificacao
    resultado: ResultadoVerificacao | None
    fonte: str | None
    verificada_em: datetime | None


class VerificacoesSaida(BaseModel):
    identidade_id: UUID
    status: StatusIdentidade
    ativada_em: datetime | None
    camadas: list[CamadaSaida]
    # Só na resposta da prova de vida, quando o representante precisa ir ao provedor
    url_prova_de_vida: str | None = None

    @classmethod
    def de_identidade(
        cls,
        identidade: Identidade,
        ultimas: dict[CamadaVerificacao, Verificacao | None],
    ) -> Self:
        camadas = []
        for camada in CamadaVerificacao:
            verificacao = ultimas.get(camada)
            camadas.append(
                CamadaSaida(
                    camada=camada,
                    resultado=verificacao.resultado if verificacao else None,
                    fonte=verificacao.fonte if verificacao else None,
                    verificada_em=verificacao.verificada_em if verificacao else None,
                )
            )
        return cls(
            identidade_id=identidade.id,
            status=identidade.status,
            ativada_em=identidade.ativada_em,
            camadas=camadas,
        )


class LinhaLoteEntrada(BaseModel):
    model_config = ConfigDict(str_strip_whitespace=True)

    cnpj: str = Field(max_length=20)
    chave_pix: str | None = Field(default=None, max_length=77)
    banco: str | None = Field(default=None, max_length=5)
    agencia: str | None = Field(default=None, max_length=8)
    conta: str | None = Field(default=None, max_length=16)


class LoteEntrada(BaseModel):
    linhas: list[LinhaLoteEntrada] = Field(min_length=1, max_length=1000)


class LinhaLoteSaida(BaseModel):
    cnpj: str
    # verificada | nao_verificada | nao_cadastrado | cnpj_invalido
    situacao: str
    razao_social: str | None
    # confere | diverge | None (conta não informada na linha)
    conta: str | None
