from datetime import UTC, datetime
from enum import StrEnum
from uuid import UUID, uuid4

from sqlalchemy import DateTime, Enum, ForeignKey, String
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


class CamadaVerificacao(StrEnum):
    empresa = "empresa"
    cpf_no_qsa = "cpf_no_qsa"
    prova_de_vida = "prova_de_vida"
    titularidade = "titularidade"


class ResultadoVerificacao(StrEnum):
    aprovada = "aprovada"
    reprovada = "reprovada"
    pendente = "pendente"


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
    # use_alter quebra o ciclo identidade ↔ conta_bancaria em sorted_tables.
    conta_vigente_id: Mapped[UUID | None] = mapped_column(
        ForeignKey("conta_bancaria.id", use_alter=True)
    )
    criada_em: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), default=lambda: datetime.now(UTC)
    )
    ativada_em: Mapped[datetime | None] = mapped_column(DateTime(timezone=True))


class Verificacao(Base):
    __tablename__ = "verificacao"

    id: Mapped[UUID] = mapped_column(primary_key=True, default=uuid4)
    identidade_id: Mapped[UUID] = mapped_column(ForeignKey("identidade.id"), index=True)
    camada: Mapped[CamadaVerificacao] = mapped_column(
        Enum(CamadaVerificacao, native_enum=False, length=20)
    )
    resultado: Mapped[ResultadoVerificacao] = mapped_column(
        Enum(ResultadoVerificacao, native_enum=False, length=20)
    )
    fonte: Mapped[str] = mapped_column(String(200))
    referencia_externa: Mapped[str | None] = mapped_column(String(100))
    verificada_em: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), default=lambda: datetime.now(UTC)
    )
