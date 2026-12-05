from datetime import UTC, datetime
from enum import StrEnum
from uuid import UUID, uuid4

from sqlalchemy import DateTime, Enum, ForeignKey, String, UniqueConstraint
from sqlalchemy.orm import Mapped, mapped_column

from app.core.banco import Base


class TipoCanal(StrEnum):
    site = "site"
    perfil = "perfil"
    carteira = "carteira"
    comunicado = "comunicado"


class PlataformaPerfil(StrEnum):
    instagram = "instagram"
    x = "x"
    linkedin = "linkedin"
    tiktok = "tiktok"
    facebook = "facebook"
    youtube = "youtube"


class CanalOficial(Base):
    """Site, perfil, carteira ou comunicado que uma empresa verificada declara."""

    __tablename__ = "canal_oficial"
    # Um canal só pode ser de uma empresa: quem cadastra primeiro fica com ele.
    __table_args__ = (UniqueConstraint("tipo", "plataforma", "valor"),)

    id: Mapped[UUID] = mapped_column(primary_key=True, default=uuid4)
    identidade_id: Mapped[UUID] = mapped_column(ForeignKey("identidade.id"), index=True)
    tipo: Mapped[TipoCanal] = mapped_column(
        Enum(TipoCanal, native_enum=False, length=10)
    )
    # Vazio fora de perfil; o NULL quebraria a unicidade no Postgres.
    plataforma: Mapped[str] = mapped_column(String(20), default="")
    # Domínio, @ sem o arroba, endereço 0x ou código IDT-XXXX-XXXX (gerado por nós).
    valor: Mapped[str] = mapped_column(String(200))
    # Só para comunicado: do que ele trata, para quem confere.
    titulo: Mapped[str | None] = mapped_column(String(200))
    # Transação que gravou o hash do canal no RegistroOficial (Sepolia).
    tx_registro: Mapped[str | None] = mapped_column(String(66))
    criado_em: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), default=lambda: datetime.now(UTC)
    )
