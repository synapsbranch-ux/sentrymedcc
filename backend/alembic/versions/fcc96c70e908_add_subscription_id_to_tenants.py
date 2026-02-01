"""add subscription_id to tenants

Revision ID: fcc96c70e908
Revises: 9c8d084a3d95
Create Date: 2026-01-29 18:26:04.654462

"""
from typing import Sequence, Union

from alembic import op
import sqlalchemy as sa


# revision identifiers, used by Alembic.
revision: str = 'fcc96c70e908'
down_revision: Union[str, Sequence[str], None] = '9c8d084a3d95'
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    """Upgrade schema."""
    op.add_column('tenants', sa.Column('subscription_id', sa.String(), nullable=True))


def downgrade() -> None:
    """Downgrade schema."""
    op.drop_column('tenants', 'subscription_id')
