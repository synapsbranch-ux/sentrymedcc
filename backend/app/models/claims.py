from datetime import datetime
from typing import Optional
from uuid import UUID, uuid4
from sqlmodel import SQLModel, Field
from decimal import Decimal
from enum import Enum

class ClaimStatus(str, Enum):
    DRAFT = "draft"
    SUBMITTED = "submitted"
    PENDING = "pending"
    APPROVED = "approved"
    DENIED = "denied"
    PAID = "paid"

class ClaimType(str, Enum):
    INPATIENT = "inpatient"
    OUTPATIENT = "outpatient"
    EMERGENCY = "emergency"
    LAB = "lab"
    PHARMACY = "pharmacy"

class InsuranceClaim(SQLModel, table=True):
    __tablename__ = "insurance_claims"
    
    id: UUID = Field(default_factory=uuid4, primary_key=True)
    tenant_id: UUID = Field(index=True, nullable=False)
    
    # Core References
    patient_id: UUID = Field(index=True, nullable=False)
    encounter_id: Optional[UUID] = Field(default=None, index=True)
    invoice_id: Optional[UUID] = Field(default=None)
    
    # Insurance Info
    insurance_provider: str
    policy_number: str
    member_id: str
    
    # Claim Details
    claim_number: str = Field(index=True, unique=True)
    claim_type: str = Field(default=ClaimType.OUTPATIENT)
    status: str = Field(default=ClaimStatus.DRAFT, index=True)
    
    # Financial
    amount_claimed: Decimal = Field(default=Decimal("0.00"), max_digits=10, decimal_places=2)
    amount_approved: Optional[Decimal] = Field(default=None, max_digits=10, decimal_places=2)
    amount_paid: Optional[Decimal] = Field(default=None, max_digits=10, decimal_places=2)
    
    # Dates
    service_date: datetime
    submitted_at: Optional[datetime] = None
    processed_at: Optional[datetime] = None
    
    # Notes
    diagnosis_codes: Optional[str] = None  # Comma-separated ICD-10 codes
    procedure_codes: Optional[str] = None  # Comma-separated CPT codes
    notes: Optional[str] = None
    denial_reason: Optional[str] = None
    
    # Audit
    created_by_id: UUID
    created_at: datetime = Field(default_factory=datetime.utcnow)
    updated_at: datetime = Field(default_factory=datetime.utcnow)
