"""add permissions to roles

Revision ID: 9c8d084a3d95
Revises: 9f6c86716e75
Create Date: 2026-01-29 17:52:25.317814

"""
from typing import Sequence, Union

from alembic import op
import sqlalchemy as sa


# revision identifiers, used by Alembic.
revision: str = '9c8d084a3d95'
down_revision: Union[str, Sequence[str], None] = '9f6c86716e75'
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    """Upgrade schema."""
    op.add_column('roles', sa.Column('permissions', sa.JSON(), nullable=True))


def downgrade() -> None:
    """Downgrade schema."""
    op.drop_column('roles', 'permissions')
