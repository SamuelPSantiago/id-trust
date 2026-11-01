from datetime import UTC, datetime
from uuid import UUID, uuid4

from sqlalchemy import BigInteger, DateTime, ForeignKey, LargeBinary, String
from sqlalchemy.orm import Mapped, mapped_column

from app.core.banco import Base
from app.core.seguranca import CampoCifrado


class UsuarioPagador(Base):
    __tablename__ = "usuario_pagador"

    id: Mapped[UUID] = mapped_column(primary_key=True, default=uuid4)
    pagador_id: Mapped[UUID] = mapped_column(ForeignKey("pagador.id"))
    email: Mapped[str] = mapped_column(String(254), unique=True)
    senha_hash: Mapped[str] = mapped_column(String(255))


class Representante(Base):
    __tablename__ = "representante"

    id: Mapped[UUID] = mapped_column(primary_key=True, default=uuid4)
    identidade_id: Mapped[UUID] = mapped_column(
        ForeignKey("identidade.id"), unique=True
    )
    nome: Mapped[str] = mapped_column(String(200))
    cpf_cifrado: Mapped[str] = mapped_column(CampoCifrado)
    email: Mapped[str] = mapped_column(String(254))
    totp_segredo_cifrado: Mapped[str | None] = mapped_column(CampoCifrado)
    totp_confirmado_em: Mapped[datetime | None] = mapped_column(DateTime(timezone=True))
    totp_falhas: Mapped[int] = mapped_column(default=0, server_default="0")
    totp_bloqueado_ate: Mapped[datetime | None] = mapped_column(DateTime(timezone=True))
    totp_ultimo_passo: Mapped[int | None] = mapped_column(BigInteger)


class CredencialPasskey(Base):
    __tablename__ = "credencial_passkey"

    id: Mapped[UUID] = mapped_column(primary_key=True, default=uuid4)
    representante_id: Mapped[UUID] = mapped_column(
        ForeignKey("representante.id"), unique=True
    )
    credential_id: Mapped[bytes] = mapped_column(LargeBinary, unique=True)
    chave_publica: Mapped[bytes] = mapped_column(LargeBinary)
    sign_count: Mapped[int]
    criada_em: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), default=lambda: datetime.now(UTC)
    )
