from datetime import UTC, datetime
from enum import StrEnum
from uuid import UUID, uuid4

from sqlalchemy import DateTime, Enum, String
from sqlalchemy.orm import Mapped, mapped_column

from app.core.banco import Base


class StatusIdentidade(StrEnum):
    em_verificacao = "em_verificacao"
    ativa = "ativa"
    em_revisao = "em_revisao"
    suspensa = "suspensa"


class TipoCanal(StrEnum):
    email = "email"
    telefone = "telefone"


class Identidade(Base):
    __tablename__ = "identidade"

    id: Mapped[UUID] = mapped_column(primary_key=True, default=uuid4)
    cnpj: Mapped[str] = mapped_column(String(14), unique=True)
    razao_social: Mapped[str] = mapped_column(String(200))
    status: Mapped[StatusIdentidade] = mapped_column(
        Enum(StatusIdentidade, native_enum=False, length=20),
        default=StatusIdentidade.em_verificacao,
    )
    canal_tipo: Mapped[TipoCanal] = mapped_column(
        Enum(TipoCanal, native_enum=False, length=10)
    )
    canal_original: Mapped[str] = mapped_column(String(254))
    canal_confirmado_em: Mapped[datetime | None] = mapped_column(
        DateTime(timezone=True)
    )
    criada_em: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), default=lambda: datetime.now(UTC)
    )
