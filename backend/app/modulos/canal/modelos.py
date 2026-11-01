from datetime import UTC, datetime
from uuid import UUID, uuid4

from sqlalchemy import DateTime, ForeignKey, String, Text
from sqlalchemy.orm import Mapped, mapped_column

from app.core.banco import Base


def agora() -> datetime:
    return datetime.now(UTC)


class ConfirmacaoCanal(Base):
    __tablename__ = "confirmacao_canal"

    id: Mapped[UUID] = mapped_column(primary_key=True, default=uuid4)
    identidade_id: Mapped[UUID] = mapped_column(ForeignKey("identidade.id"))
    finalidade: Mapped[str] = mapped_column(String(40))
    destino: Mapped[str] = mapped_column(String(254))
    codigo_hash: Mapped[str] = mapped_column(String(64))
    tentativas: Mapped[int] = mapped_column(default=0)
    expira_em: Mapped[datetime] = mapped_column(DateTime(timezone=True))
    criada_em: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=agora)
    usada_em: Mapped[datetime | None] = mapped_column(DateTime(timezone=True))
    invalidada_em: Mapped[datetime | None] = mapped_column(DateTime(timezone=True))


class MensagemCaixaSaida(Base):
    __tablename__ = "mensagem_caixa_saida"

    id: Mapped[UUID] = mapped_column(primary_key=True, default=uuid4)
    destino: Mapped[str] = mapped_column(String(254))
    assunto: Mapped[str] = mapped_column(String(200))
    corpo: Mapped[str] = mapped_column(Text)
    criada_em: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=agora)
