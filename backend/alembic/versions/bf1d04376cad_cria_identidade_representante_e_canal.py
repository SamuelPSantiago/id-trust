"""cria_identidade_representante_e_canal

Revision ID: bf1d04376cad
Revises: 27937b5c8389
Create Date: 2026-11-01 09:40:23.398916

"""

from collections.abc import Sequence

import sqlalchemy as sa

from alembic import op

revision: str = "bf1d04376cad"
down_revision: str | Sequence[str] | None = "27937b5c8389"
branch_labels: str | Sequence[str] | None = None
depends_on: str | Sequence[str] | None = None


def upgrade() -> None:
    op.create_table(
        "identidade",
        sa.Column("id", sa.Uuid(), nullable=False),
        sa.Column("cnpj", sa.String(length=14), nullable=False),
        sa.Column("razao_social", sa.String(length=200), nullable=False),
        sa.Column(
            "status",
            sa.Enum(
                "em_verificacao",
                "ativa",
                "em_revisao",
                "suspensa",
                name="statusidentidade",
                native_enum=False,
                length=20,
            ),
            nullable=False,
        ),
        sa.Column(
            "canal_tipo",
            sa.Enum(
                "email", "telefone", name="tipocanal", native_enum=False, length=10
            ),
            nullable=False,
        ),
        sa.Column("canal_original", sa.String(length=254), nullable=False),
        sa.Column("canal_confirmado_em", sa.DateTime(timezone=True), nullable=True),
        sa.Column("criada_em", sa.DateTime(timezone=True), nullable=False),
        sa.PrimaryKeyConstraint("id", name=op.f("pk_identidade")),
        sa.UniqueConstraint("cnpj", name=op.f("uq_identidade_cnpj")),
    )
    op.create_table(
        "mensagem_caixa_saida",
        sa.Column("id", sa.Uuid(), nullable=False),
        sa.Column("destino", sa.String(length=254), nullable=False),
        sa.Column("assunto", sa.String(length=200), nullable=False),
        sa.Column("corpo", sa.Text(), nullable=False),
        sa.Column("criada_em", sa.DateTime(timezone=True), nullable=False),
        sa.PrimaryKeyConstraint("id", name=op.f("pk_mensagem_caixa_saida")),
    )
    op.create_table(
        "confirmacao_canal",
        sa.Column("id", sa.Uuid(), nullable=False),
        sa.Column("identidade_id", sa.Uuid(), nullable=False),
        sa.Column("finalidade", sa.String(length=40), nullable=False),
        sa.Column("destino", sa.String(length=254), nullable=False),
        sa.Column("codigo_hash", sa.String(length=64), nullable=False),
        sa.Column("tentativas", sa.Integer(), nullable=False),
        sa.Column("expira_em", sa.DateTime(timezone=True), nullable=False),
        sa.Column("criada_em", sa.DateTime(timezone=True), nullable=False),
        sa.Column("usada_em", sa.DateTime(timezone=True), nullable=True),
        sa.Column("invalidada_em", sa.DateTime(timezone=True), nullable=True),
        sa.ForeignKeyConstraint(
            ["identidade_id"],
            ["identidade.id"],
            name=op.f("fk_confirmacao_canal_identidade_id_identidade"),
        ),
        sa.PrimaryKeyConstraint("id", name=op.f("pk_confirmacao_canal")),
    )
    op.create_table(
        "representante",
        sa.Column("id", sa.Uuid(), nullable=False),
        sa.Column("identidade_id", sa.Uuid(), nullable=False),
        sa.Column("nome", sa.String(length=200), nullable=False),
        sa.Column("cpf_cifrado", sa.LargeBinary(), nullable=False),
        sa.Column("email", sa.String(length=254), nullable=False),
        sa.ForeignKeyConstraint(
            ["identidade_id"],
            ["identidade.id"],
            name=op.f("fk_representante_identidade_id_identidade"),
        ),
        sa.PrimaryKeyConstraint("id", name=op.f("pk_representante")),
        sa.UniqueConstraint(
            "identidade_id", name=op.f("uq_representante_identidade_id")
        ),
    )


def downgrade() -> None:
    op.drop_table("representante")
    op.drop_table("confirmacao_canal")
    op.drop_table("mensagem_caixa_saida")
    op.drop_table("identidade")
