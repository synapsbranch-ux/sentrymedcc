"""Add UserInstitution

Revision ID: 9f6c86716e75
Revises: 
Create Date: 2026-01-29 17:03:49.096819

"""
from typing import Sequence, Union

from alembic import op
import sqlalchemy as sa
from sqlalchemy.dialects import postgresql
import sqlmodel

# revision identifiers, used by Alembic.
revision: str = '9f6c86716e75'
down_revision: Union[str, Sequence[str], None] = None
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    """Upgrade schema."""
    # Only applying changes to user_institutions to match the new Model definition
    # This avoids dropping other tables that are not yet mapped.
    
    op.alter_column('user_institutions', 'is_primary',
               existing_type=sa.BOOLEAN(),
               nullable=False,
               existing_server_default=sa.text('false'))
               
    op.alter_column('user_institutions', 'created_at',
               existing_type=postgresql.TIMESTAMP(timezone=True),
               type_=sa.DateTime(),
               nullable=False,
               existing_server_default=sa.text('now()'))
               
    # Re-creating foreign keys to ensure they point to valid tables and standard naming
    # We drop by name if they exist.
    try:
        op.drop_constraint('user_institutions_institution_id_fkey', 'user_institutions', type_='foreignkey')
    except Exception:
        pass # Ignore if constraint doesn't exist
        
    try:
        op.drop_constraint('user_institutions_user_id_fkey', 'user_institutions', type_='foreignkey')
    except Exception:
        pass

    op.create_foreign_key(None, 'user_institutions', 'sys_users', ['user_id'], ['id'])
    op.create_foreign_key(None, 'user_institutions', 'institutions', ['institution_id'], ['id'])
    
    # Dropping updated_at as it is not in the model
    # op.drop_column('user_institutions', 'updated_at') # Commented out to be safe, keep data.


def downgrade() -> None:
    """Downgrade schema."""
    pass
