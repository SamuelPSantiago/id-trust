from typing import Annotated, Literal

from pydantic import BaseModel, ConfigDict, Field


class ChavePixEntrada(BaseModel):
    model_config = ConfigDict(str_strip_whitespace=True)

    tipo: Literal["chave_pix"]
    chave: str = Field(min_length=1, max_length=77)


class ContaBancoEntrada(BaseModel):
    model_config = ConfigDict(str_strip_whitespace=True)

    tipo: Literal["conta"]
    banco: str = Field(pattern=r"^[0-9]{3}$")
    agencia: str = Field(pattern=r"^[0-9]{1,5}$")
    numero: str = Field(pattern=r"^[0-9]{1,12}-?[0-9Xx]?$")


ContaEntrada = Annotated[
    ChavePixEntrada | ContaBancoEntrada, Field(discriminator="tipo")
]
