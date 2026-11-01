"""remove_pagador_e_usuario_pagador

Uma conta só: a identidade do CNPJ é fornecedor e pagador ao mesmo tempo.

Revision ID: 8d2f5b1c3e47
Revises: 4c1e9a7b2d10
Create Date: 2026-11-01 18:00:00.000000

"""

from collections.abc import Sequence

import sqlalchemy as sa

from alembic import op

revision: str = "8d2f5b1c3e47"
down_revision: str | Sequence[str] | None = "4c1e9a7b2d10"
branch_labels: str | Sequence[str] | None = None
depends_on: str | Sequence[str] | None = None


def upgrade() -> None:
    op.drop_table("usuario_pagador")
    op.drop_table("pagador")


def downgrade() -> None:
    # Recria a estrutura vazia; os dados apagados não voltam.
    op.create_table(
        "pagador",
        sa.Column("id", sa.Uuid(), nullable=False),
        sa.Column("cnpj", sa.String(length=14), nullable=False),
        sa.Column("nome", sa.String(length=200), nullable=False),
        sa.PrimaryKeyConstraint("id", name=op.f("pk_pagador")),
        sa.UniqueConstraint("cnpj", name=op.f("uq_pagador_cnpj")),
    )
    op.create_table(
        "usuario_pagador",
        sa.Column("id", sa.Uuid(), nullable=False),
        sa.Column("pagador_id", sa.Uuid(), nullable=False),
        sa.Column("email", sa.String(length=254), nullable=False),
        sa.Column("senha_hash", sa.String(length=255), nullable=False),
        sa.Column("senha_falhas", sa.Integer(), server_default="0", nullable=False),
        sa.Column("senha_bloqueado_ate", sa.DateTime(timezone=True), nullable=True),
        sa.ForeignKeyConstraint(
            ["pagador_id"],
            ["pagador.id"],
            name=op.f("fk_usuario_pagador_pagador_id_pagador"),
        ),
        sa.PrimaryKeyConstraint("id", name=op.f("pk_usuario_pagador")),
        sa.UniqueConstraint("email", name=op.f("uq_usuario_pagador_email")),
    )
