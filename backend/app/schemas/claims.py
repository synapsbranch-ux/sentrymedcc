from pydantic import BaseModel, Field
from typing import Optional, List
from datetime import datetime
from uuid import UUID
from decimal import Decimal

# Create
class ClaimCreate(BaseModel):
    patient_id: UUID
    encounter_id: Optional[UUID] = None
    invoice_id: Optional[UUID] = None
    insurance_provider: str
    policy_number: str
    member_id: str
    claim_type: str = "outpatient"
    amount_claimed: Decimal
    service_date: datetime
    diagnosis_codes: Optional[str] = None
    procedure_codes: Optional[str] = None
    notes: Optional[str] = None

# Update
class ClaimUpdate(BaseModel):
    insurance_provider: Optional[str] = None
    policy_number: Optional[str] = None
    member_id: Optional[str] = None
    claim_type: Optional[str] = None
    amount_claimed: Optional[Decimal] = None
    diagnosis_codes: Optional[str] = None
    procedure_codes: Optional[str] = None
    notes: Optional[str] = None

# Status Update
class ClaimStatusUpdate(BaseModel):
    status: str
    amount_approved: Optional[Decimal] = None
    denial_reason: Optional[str] = None

# Read
class ClaimRead(BaseModel):
    id: UUID
    tenant_id: UUID
    patient_id: UUID
    encounter_id: Optional[UUID]
    invoice_id: Optional[UUID]
    insurance_provider: str
    policy_number: str
    member_id: str
    claim_number: str
    claim_type: str
    status: str
    amount_claimed: Decimal
    amount_approved: Optional[Decimal]
    amount_paid: Optional[Decimal]
    service_date: datetime
    submitted_at: Optional[datetime]
    processed_at: Optional[datetime]
    diagnosis_codes: Optional[str]
    procedure_codes: Optional[str]
    notes: Optional[str]
    denial_reason: Optional[str]
    created_at: datetime
    
    class Config:
        from_attributes = True

# List item (summary view)
class ClaimListItem(BaseModel):
    id: UUID
    claim_number: str
    patient_id: UUID
    insurance_provider: str
    claim_type: str
    status: str
    amount_claimed: Decimal
    service_date: datetime
    
    class Config:
        from_attributes = True
