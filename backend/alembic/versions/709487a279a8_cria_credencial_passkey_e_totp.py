"""cria_credencial_passkey_e_totp

Revision ID: 709487a279a8
Revises: 00641cc9abcc
Create Date: 2026-11-01 12:11:15.538139

"""

from collections.abc import Sequence

import sqlalchemy as sa

from alembic import op

revision: str = "709487a279a8"
down_revision: str | Sequence[str] | None = "00641cc9abcc"
branch_labels: str | Sequence[str] | None = None
depends_on: str | Sequence[str] | None = None


def upgrade() -> None:
    op.create_table(
        "credencial_passkey",
        sa.Column("id", sa.Uuid(), nullable=False),
        sa.Column("representante_id", sa.Uuid(), nullable=False),
        sa.Column("credential_id", sa.LargeBinary(), nullable=False),
        sa.Column("chave_publica", sa.LargeBinary(), nullable=False),
        sa.Column("sign_count", sa.Integer(), nullable=False),
        sa.Column("criada_em", sa.DateTime(timezone=True), nullable=False),
        sa.ForeignKeyConstraint(
            ["representante_id"],
            ["representante.id"],
            name=op.f("fk_credencial_passkey_representante_id_representante"),
        ),
        sa.PrimaryKeyConstraint("id", name=op.f("pk_credencial_passkey")),
        sa.UniqueConstraint(
            "credential_id", name=op.f("uq_credencial_passkey_credential_id")
        ),
        sa.UniqueConstraint(
            "representante_id", name=op.f("uq_credencial_passkey_representante_id")
        ),
    )
    op.add_column(
        "representante",
        sa.Column("totp_segredo_cifrado", sa.LargeBinary(), nullable=True),
    )
    op.add_column(
        "representante",
        sa.Column("totp_confirmado_em", sa.DateTime(timezone=True), nullable=True),
    )
    op.add_column(
        "representante",
        sa.Column("totp_falhas", sa.Integer(), server_default="0", nullable=False),
    )
    op.add_column(
        "representante",
        sa.Column("totp_bloqueado_ate", sa.DateTime(timezone=True), nullable=True),
    )
    op.add_column(
        "representante",
        sa.Column("totp_ultimo_passo", sa.BigInteger(), nullable=True),
    )


def downgrade() -> None:
    op.drop_column("representante", "totp_ultimo_passo")
    op.drop_column("representante", "totp_bloqueado_ate")
    op.drop_column("representante", "totp_falhas")
    op.drop_column("representante", "totp_confirmado_em")
    op.drop_column("representante", "totp_segredo_cifrado")
    op.drop_table("credencial_passkey")
