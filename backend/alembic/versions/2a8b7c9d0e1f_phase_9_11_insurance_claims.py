"""Phase 9-11 insurance_claims

Revision ID: 2a8b7c9d0e1f
Revises: 197bc825dd1f
Create Date: 2026-02-01 12:00:00.000000

"""
from typing import Sequence, Union

from alembic import op
import sqlalchemy as sa
import sqlmodel

# revision identifiers, used by Alembic.
revision: str = '2a8b7c9d0e1f'
down_revision: Union[str, Sequence[str], None] = '197bc825dd1f'
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    # Create insurance_claims table
    bind = op.get_bind()
    inspector = sa.inspect(bind)
    if not inspector.has_table('insurance_claims'):
        op.create_table(
            'insurance_claims',
            sa.Column('id', sa.Uuid(), nullable=False),
            sa.Column('tenant_id', sa.Uuid(), nullable=False),
            sa.Column('patient_id', sa.Uuid(), nullable=False),
            sa.Column('encounter_id', sa.Uuid(), nullable=True),
            sa.Column('invoice_id', sa.Uuid(), nullable=True),
            sa.Column('insurance_provider', sa.String(), nullable=False),
            sa.Column('policy_number', sa.String(), nullable=False),
            sa.Column('member_id', sa.String(), nullable=False),
            sa.Column('claim_number', sa.String(), nullable=False),
            sa.Column('claim_type', sa.String(), nullable=False),
            sa.Column('status', sa.String(), nullable=False),
            sa.Column('amount_claimed', sa.Numeric(10, 2), nullable=False),
            sa.Column('amount_approved', sa.Numeric(10, 2), nullable=True),
            sa.Column('amount_paid', sa.Numeric(10, 2), nullable=True),
            sa.Column('service_date', sa.DateTime(), nullable=False),
            sa.Column('submitted_at', sa.DateTime(), nullable=True),
            sa.Column('processed_at', sa.DateTime(), nullable=True),
            sa.Column('diagnosis_codes', sa.String(), nullable=True),
            sa.Column('procedure_codes', sa.String(), nullable=True),
            sa.Column('notes', sa.Text(), nullable=True),
            sa.Column('denial_reason', sa.Text(), nullable=True),
            sa.Column('created_by_id', sa.Uuid(), nullable=False),
            sa.Column('created_at', sa.DateTime(), nullable=False),
            sa.Column('updated_at', sa.DateTime(), nullable=False),
            sa.PrimaryKeyConstraint('id')
        )
        op.create_index(op.f('ix_insurance_claims_tenant_id'), 'insurance_claims', ['tenant_id'], unique=False)
        op.create_index(op.f('ix_insurance_claims_patient_id'), 'insurance_claims', ['patient_id'], unique=False)
        op.create_index(op.f('ix_insurance_claims_claim_number'), 'insurance_claims', ['claim_number'], unique=True)
        op.create_index(op.f('ix_insurance_claims_status'), 'insurance_claims', ['status'], unique=False)
        op.create_index(op.f('ix_insurance_claims_encounter_id'), 'insurance_claims', ['encounter_id'], unique=False)


def downgrade() -> None:
    op.drop_index(op.f('ix_insurance_claims_encounter_id'), table_name='insurance_claims')
    op.drop_index(op.f('ix_insurance_claims_status'), table_name='insurance_claims')
    op.drop_index(op.f('ix_insurance_claims_claim_number'), table_name='insurance_claims')
    op.drop_index(op.f('ix_insurance_claims_patient_id'), table_name='insurance_claims')
    op.drop_index(op.f('ix_insurance_claims_tenant_id'), table_name='insurance_claims')
    op.drop_table('insurance_claims')
