from datetime import UTC, datetime
from enum import StrEnum
from uuid import UUID, uuid4

from sqlalchemy import DateTime, Enum, ForeignKey, String, UniqueConstraint
from sqlalchemy.orm import Mapped, mapped_column

from app.core.banco import Base
from app.core.seguranca import CampoCifrado


class TipoConta(StrEnum):
    conta = "conta"
    chave_pix = "chave_pix"


class ContaBancaria(Base):
    __tablename__ = "conta_bancaria"
    __table_args__ = (UniqueConstraint("identidade_id", "versao"),)

    id: Mapped[UUID] = mapped_column(primary_key=True, default=uuid4)
    identidade_id: Mapped[UUID] = mapped_column(ForeignKey("identidade.id"))
    versao: Mapped[int]
    tipo: Mapped[TipoConta] = mapped_column(
        Enum(TipoConta, native_enum=False, length=10)
    )
    dados_cifrados: Mapped[str] = mapped_column(CampoCifrado)
    titular_documento: Mapped[str | None] = mapped_column(String(14))
    criada_em: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), default=lambda: datetime.now(UTC)
    )
