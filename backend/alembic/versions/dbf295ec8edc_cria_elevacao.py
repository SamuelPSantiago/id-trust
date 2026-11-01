"""cria_elevacao

Revision ID: dbf295ec8edc
Revises: 709487a279a8
Create Date: 2026-11-01 12:43:00.428796

"""

from collections.abc import Sequence

import sqlalchemy as sa

from alembic import op

revision: str = "dbf295ec8edc"
down_revision: str | Sequence[str] | None = "709487a279a8"
branch_labels: str | Sequence[str] | None = None
depends_on: str | Sequence[str] | None = None


def upgrade() -> None:
    op.create_table(
        "elevacao",
        sa.Column("id", sa.Uuid(), nullable=False),
        sa.Column("representante_id", sa.Uuid(), nullable=False),
        sa.Column(
            "acao",
            sa.Enum("troca_conta", name="acaosensivel", native_enum=False, length=30),
            nullable=False,
        ),
        sa.Column(
            "fator",
            sa.Enum(
                "passkey",
                "totp",
                name="fatorautenticacao",
                native_enum=False,
                length=10,
            ),
            nullable=False,
        ),
        sa.Column("criada_em", sa.DateTime(timezone=True), nullable=False),
        sa.Column("expira_em", sa.DateTime(timezone=True), nullable=False),
        sa.Column("usada_em", sa.DateTime(timezone=True), nullable=True),
        sa.Column("desafio_hash", sa.LargeBinary(), nullable=True),
        sa.ForeignKeyConstraint(
            ["representante_id"],
            ["representante.id"],
            name=op.f("fk_elevacao_representante_id_representante"),
        ),
        sa.PrimaryKeyConstraint("id", name=op.f("pk_elevacao")),
        sa.UniqueConstraint("desafio_hash", name=op.f("uq_elevacao_desafio_hash")),
    )
    op.create_index(
        op.f("ix_elevacao_representante_id"),
        "elevacao",
        ["representante_id"],
        unique=False,
    )


def downgrade() -> None:
    op.drop_index(op.f("ix_elevacao_representante_id"), table_name="elevacao")
    op.drop_table("elevacao")
