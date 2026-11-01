from datetime import datetime
from uuid import UUID

from pydantic import BaseModel, ConfigDict


class MensagemSaida(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: UUID
    destino: str
    assunto: str
    corpo: str
    criada_em: datetime


class ListaMensagensSaida(BaseModel):
    itens: list[MensagemSaida]
