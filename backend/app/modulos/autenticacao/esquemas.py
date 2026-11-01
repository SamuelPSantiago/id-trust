from datetime import datetime
from typing import Any, Literal
from uuid import UUID

from pydantic import BaseModel, ConfigDict, Field, field_validator

from app.core.documentos import cnpj_valido


class CredencialEntrada(BaseModel):
    credencial: dict[str, Any]


class CodigoTotpEntrada(BaseModel):
    codigo: str = Field(pattern=r"^[0-9]{6}$")


class LoginOpcoesEntrada(BaseModel):
    model_config = ConfigDict(str_strip_whitespace=True)

    cnpj: str

    @field_validator("cnpj")
    @classmethod
    def validar_cnpj(cls, valor: str) -> str:
        if not cnpj_valido(valor):
            raise ValueError("CNPJ inválido")
        return valor


class LoginTotpEntrada(LoginOpcoesEntrada):
    codigo: str = Field(pattern=r"^[0-9]{6}$")


class TotpRegistroSaida(BaseModel):
    segredo: str
    uri: str


class SessaoSaida(BaseModel):
    papel: Literal["representante"] = "representante"
    identidade_id: UUID
    cnpj: str
    razao_social: str


class LoginOpcoesSaida(BaseModel):
    fator: Literal["passkey", "totp"]
    opcoes_passkey: dict[str, Any] | None


class LoginTotpSaida(BaseModel):
    autenticado: bool
    motivo: Literal["codigo_invalido", "bloqueado"] | None
    bloqueado_ate: datetime | None = None
    sessao: SessaoSaida | None
