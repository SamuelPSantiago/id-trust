from datetime import UTC, datetime
from enum import StrEnum
from uuid import UUID, uuid4

from sqlalchemy import BigInteger, DateTime, Enum, ForeignKey, LargeBinary, String
from sqlalchemy.orm import Mapped, mapped_column

from app.core.banco import Base
from app.core.seguranca import CampoCifrado


class AcaoSensivel(StrEnum):
    troca_conta = "troca_conta"


class FatorAutenticacao(StrEnum):
    passkey = "passkey"
    totp = "totp"


class UsuarioPagador(Base):
    __tablename__ = "usuario_pagador"

    id: Mapped[UUID] = mapped_column(primary_key=True, default=uuid4)
    pagador_id: Mapped[UUID] = mapped_column(ForeignKey("pagador.id"))
    email: Mapped[str] = mapped_column(String(254), unique=True)
    senha_hash: Mapped[str] = mapped_column(String(255))
    senha_falhas: Mapped[int] = mapped_column(default=0, server_default="0")
    senha_bloqueado_ate: Mapped[datetime | None] = mapped_column(
        DateTime(timezone=True)
    )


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


class Elevacao(Base):
    __tablename__ = "elevacao"

    id: Mapped[UUID] = mapped_column(primary_key=True, default=uuid4)
    representante_id: Mapped[UUID] = mapped_column(
        ForeignKey("representante.id"), index=True
    )
    acao: Mapped[AcaoSensivel] = mapped_column(
        Enum(AcaoSensivel, native_enum=False, length=30)
    )
    fator: Mapped[FatorAutenticacao] = mapped_column(
        Enum(FatorAutenticacao, native_enum=False, length=10)
    )
    criada_em: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), default=lambda: datetime.now(UTC)
    )
    expira_em: Mapped[datetime] = mapped_column(DateTime(timezone=True))
    usada_em: Mapped[datetime | None] = mapped_column(DateTime(timezone=True))
    # O desafio vive no cookie, que pode ser reenviado; o hash único barra o replay.
    desafio_hash: Mapped[bytes | None] = mapped_column(LargeBinary, unique=True)
