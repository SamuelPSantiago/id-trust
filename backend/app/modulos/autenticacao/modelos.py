from uuid import UUID, uuid4

from sqlalchemy import ForeignKey, String
from sqlalchemy.orm import Mapped, mapped_column

from app.core.banco import Base


class UsuarioPagador(Base):
    __tablename__ = "usuario_pagador"

    id: Mapped[UUID] = mapped_column(primary_key=True, default=uuid4)
    pagador_id: Mapped[UUID] = mapped_column(ForeignKey("pagador.id"))
    email: Mapped[str] = mapped_column(String(254), unique=True)
    senha_hash: Mapped[str] = mapped_column(String(255))
