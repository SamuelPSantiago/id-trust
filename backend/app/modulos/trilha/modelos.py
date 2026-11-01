from datetime import UTC, datetime
from typing import Any
from uuid import UUID, uuid4

from sqlalchemy import DateTime, ForeignKey, String
from sqlalchemy.dialects.postgresql import JSONB
from sqlalchemy.orm import Mapped, mapped_column

from app.core.banco import Base


class EventoTrilha(Base):
    __tablename__ = "evento_trilha"

    id: Mapped[UUID] = mapped_column(primary_key=True, default=uuid4)
    identidade_id: Mapped[UUID] = mapped_column(ForeignKey("identidade.id"), index=True)
    tipo: Mapped[str] = mapped_column(String(40))
    fonte: Mapped[str] = mapped_column(String(200))
    resultado: Mapped[str] = mapped_column(String(40))
    dados: Mapped[dict[str, Any]] = mapped_column(JSONB, default=dict)
    ator: Mapped[str] = mapped_column(String(20))
    ocorrido_em: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), default=lambda: datetime.now(UTC)
    )
