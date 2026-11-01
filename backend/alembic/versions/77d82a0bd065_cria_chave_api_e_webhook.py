"""cria_chave_api_e_webhook

Revision ID: 77d82a0bd065
Revises: 8d2f5b1c3e47
Create Date: 2026-11-01 15:10:27.565999

"""

from collections.abc import Sequence

import sqlalchemy as sa

from alembic import op

revision: str = "77d82a0bd065"
down_revision: str | Sequence[str] | None = "8d2f5b1c3e47"
branch_labels: str | Sequence[str] | None = None
depends_on: str | Sequence[str] | None = None


def upgrade() -> None:
    op.create_table(
        "chave_api",
        sa.Column("id", sa.Uuid(), nullable=False),
        sa.Column("identidade_id", sa.Uuid(), nullable=False),
        sa.Column("prefixo", sa.String(length=12), nullable=False),
        sa.Column("hash", sa.String(length=64), nullable=False),
        sa.Column("chave_cifrada", sa.LargeBinary(), nullable=False),
        sa.Column("criada_em", sa.DateTime(timezone=True), nullable=False),
        sa.Column("revogada_em", sa.DateTime(timezone=True), nullable=True),
        sa.ForeignKeyConstraint(
            ["identidade_id"],
            ["identidade.id"],
            name=op.f("fk_chave_api_identidade_id_identidade"),
        ),
        sa.PrimaryKeyConstraint("id", name=op.f("pk_chave_api")),
        sa.UniqueConstraint("hash", name=op.f("uq_chave_api_hash")),
    )
    op.create_index(
        op.f("ix_chave_api_identidade_id"), "chave_api", ["identidade_id"], unique=False
    )
    op.create_table(
        "webhook",
        sa.Column("id", sa.Uuid(), nullable=False),
        sa.Column("identidade_id", sa.Uuid(), nullable=False),
        sa.Column(
            "destino",
            sa.Enum("erp", "crm", name="destinowebhook", native_enum=False, length=10),
            nullable=False,
        ),
        sa.Column("url", sa.String(length=500), nullable=False),
        sa.Column("segredo_cifrado", sa.LargeBinary(), nullable=False),
        sa.Column("criado_em", sa.DateTime(timezone=True), nullable=False),
        sa.Column("ultimo_envio_em", sa.DateTime(timezone=True), nullable=True),
        sa.Column("ultimo_status", sa.Integer(), nullable=True),
        sa.ForeignKeyConstraint(
            ["identidade_id"],
            ["identidade.id"],
            name=op.f("fk_webhook_identidade_id_identidade"),
        ),
        sa.PrimaryKeyConstraint("id", name=op.f("pk_webhook")),
        sa.UniqueConstraint(
            "identidade_id", "destino", name=op.f("uq_webhook_identidade_id")
        ),
    )


def downgrade() -> None:
    op.drop_table("webhook")
    op.drop_index(op.f("ix_chave_api_identidade_id"), table_name="chave_api")
    op.drop_table("chave_api")
