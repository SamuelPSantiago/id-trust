from datetime import UTC, datetime
from enum import StrEnum
from uuid import UUID, uuid4

from sqlalchemy import DateTime, Enum, ForeignKey, String, UniqueConstraint
from sqlalchemy.orm import Mapped, mapped_column

from app.core.banco import Base
from app.core.seguranca import CampoCifrado


class DestinoWebhook(StrEnum):
    erp = "erp"
    crm = "crm"


class ChaveApi(Base):
    __tablename__ = "chave_api"

    id: Mapped[UUID] = mapped_column(primary_key=True, default=uuid4)
    identidade_id: Mapped[UUID] = mapped_column(ForeignKey("identidade.id"), index=True)
    prefixo: Mapped[str] = mapped_column(String(12))
    # O hash autentica as chamadas; a cópia cifrada deixa o painel mostrar a chave.
    hash: Mapped[str] = mapped_column(String(64), unique=True)
    chave_cifrada: Mapped[str] = mapped_column(CampoCifrado)
    criada_em: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), default=lambda: datetime.now(UTC)
    )
    revogada_em: Mapped[datetime | None] = mapped_column(DateTime(timezone=True))


class Webhook(Base):
    __tablename__ = "webhook"
    __table_args__ = (UniqueConstraint("identidade_id", "destino"),)

    id: Mapped[UUID] = mapped_column(primary_key=True, default=uuid4)
    identidade_id: Mapped[UUID] = mapped_column(ForeignKey("identidade.id"))
    destino: Mapped[DestinoWebhook] = mapped_column(
        Enum(DestinoWebhook, native_enum=False, length=10)
    )
    url: Mapped[str] = mapped_column(String(500))
    segredo_cifrado: Mapped[str] = mapped_column(CampoCifrado)
    criado_em: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), default=lambda: datetime.now(UTC)
    )
    ultimo_envio_em: Mapped[datetime | None] = mapped_column(DateTime(timezone=True))
    # Status HTTP da última entrega; 0 quando o destino nem respondeu.
    ultimo_status: Mapped[int | None]
