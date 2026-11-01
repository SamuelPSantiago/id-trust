from uuid import UUID, uuid4

from sqlalchemy import String
from sqlalchemy.orm import Mapped, mapped_column

from app.core.banco import Base


class Pagador(Base):
    __tablename__ = "pagador"

    id: Mapped[UUID] = mapped_column(primary_key=True, default=uuid4)
    cnpj: Mapped[str] = mapped_column(String(14), unique=True)
    nome: Mapped[str] = mapped_column(String(200))
