"""cria_verificacao_conta_e_trilha

Revision ID: 00641cc9abcc
Revises: bf1d04376cad
Create Date: 2026-11-01 10:55:08.594817

"""

from collections.abc import Sequence

import sqlalchemy as sa
from sqlalchemy.dialects import postgresql

from alembic import op

revision: str = "00641cc9abcc"
down_revision: str | Sequence[str] | None = "bf1d04376cad"
branch_labels: str | Sequence[str] | None = None
depends_on: str | Sequence[str] | None = None


def upgrade() -> None:
    op.create_table(
        "conta_bancaria",
        sa.Column("id", sa.Uuid(), nullable=False),
        sa.Column("identidade_id", sa.Uuid(), nullable=False),
        sa.Column("versao", sa.Integer(), nullable=False),
        sa.Column(
            "tipo",
            sa.Enum(
                "conta", "chave_pix", name="tipoconta", native_enum=False, length=10
            ),
            nullable=False,
        ),
        sa.Column("dados_cifrados", sa.LargeBinary(), nullable=False),
        sa.Column("titular_documento", sa.String(length=14), nullable=True),
        sa.Column("criada_em", sa.DateTime(timezone=True), nullable=False),
        sa.ForeignKeyConstraint(
            ["identidade_id"],
            ["identidade.id"],
            name=op.f("fk_conta_bancaria_identidade_id_identidade"),
        ),
        sa.PrimaryKeyConstraint("id", name=op.f("pk_conta_bancaria")),
        sa.UniqueConstraint(
            "identidade_id", "versao", name=op.f("uq_conta_bancaria_identidade_id")
        ),
    )
    op.create_table(
        "evento_trilha",
        sa.Column("id", sa.Uuid(), nullable=False),
        sa.Column("identidade_id", sa.Uuid(), nullable=False),
        sa.Column("tipo", sa.String(length=40), nullable=False),
        sa.Column("fonte", sa.String(length=200), nullable=False),
        sa.Column("resultado", sa.String(length=40), nullable=False),
        sa.Column("dados", postgresql.JSONB(astext_type=sa.Text()), nullable=False),
        sa.Column("ator", sa.String(length=20), nullable=False),
        sa.Column("ocorrido_em", sa.DateTime(timezone=True), nullable=False),
        sa.ForeignKeyConstraint(
            ["identidade_id"],
            ["identidade.id"],
            name=op.f("fk_evento_trilha_identidade_id_identidade"),
        ),
        sa.PrimaryKeyConstraint("id", name=op.f("pk_evento_trilha")),
    )
    op.create_index(
        op.f("ix_evento_trilha_identidade_id"),
        "evento_trilha",
        ["identidade_id"],
        unique=False,
    )
    op.create_table(
        "verificacao",
        sa.Column("id", sa.Uuid(), nullable=False),
        sa.Column("identidade_id", sa.Uuid(), nullable=False),
        sa.Column(
            "camada",
            sa.Enum(
                "empresa",
                "cpf_no_qsa",
                "prova_de_vida",
                "titularidade",
                name="camadaverificacao",
                native_enum=False,
                length=20,
            ),
            nullable=False,
        ),
        sa.Column(
            "resultado",
            sa.Enum(
                "aprovada",
                "reprovada",
                "pendente",
                name="resultadoverificacao",
                native_enum=False,
                length=20,
            ),
            nullable=False,
        ),
        sa.Column("fonte", sa.String(length=200), nullable=False),
        sa.Column("referencia_externa", sa.String(length=100), nullable=True),
        sa.Column("verificada_em", sa.DateTime(timezone=True), nullable=False),
        sa.ForeignKeyConstraint(
            ["identidade_id"],
            ["identidade.id"],
            name=op.f("fk_verificacao_identidade_id_identidade"),
        ),
        sa.PrimaryKeyConstraint("id", name=op.f("pk_verificacao")),
    )
    op.create_index(
        op.f("ix_verificacao_identidade_id"),
        "verificacao",
        ["identidade_id"],
        unique=False,
    )
    op.add_column("identidade", sa.Column("conta_vigente_id", sa.Uuid(), nullable=True))
    op.add_column(
        "identidade", sa.Column("ativada_em", sa.DateTime(timezone=True), nullable=True)
    )
    op.create_foreign_key(
        op.f("fk_identidade_conta_vigente_id_conta_bancaria"),
        "identidade",
        "conta_bancaria",
        ["conta_vigente_id"],
        ["id"],
    )


def downgrade() -> None:
    op.drop_constraint(
        op.f("fk_identidade_conta_vigente_id_conta_bancaria"),
        "identidade",
        type_="foreignkey",
    )
    op.drop_column("identidade", "ativada_em")
    op.drop_column("identidade", "conta_vigente_id")
    op.drop_index(op.f("ix_verificacao_identidade_id"), table_name="verificacao")
    op.drop_table("verificacao")
    op.drop_index(op.f("ix_evento_trilha_identidade_id"), table_name="evento_trilha")
    op.drop_table("evento_trilha")
    op.drop_table("conta_bancaria")
