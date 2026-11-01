"""conta_falhas_de_senha_do_pagador

Revision ID: 4c1e9a7b2d10
Revises: dbf295ec8edc
Create Date: 2026-11-01 15:00:00.000000

"""

from collections.abc import Sequence

import sqlalchemy as sa

from alembic import op

revision: str = "4c1e9a7b2d10"
down_revision: str | Sequence[str] | None = "dbf295ec8edc"
branch_labels: str | Sequence[str] | None = None
depends_on: str | Sequence[str] | None = None


def upgrade() -> None:
    op.add_column(
        "usuario_pagador",
        sa.Column("senha_falhas", sa.Integer(), server_default="0", nullable=False),
    )
    op.add_column(
        "usuario_pagador",
        sa.Column("senha_bloqueado_ate", sa.DateTime(timezone=True), nullable=True),
    )


def downgrade() -> None:
    op.drop_column("usuario_pagador", "senha_bloqueado_ate")
    op.drop_column("usuario_pagador", "senha_falhas")
