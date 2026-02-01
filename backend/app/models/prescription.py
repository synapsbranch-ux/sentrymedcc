from datetime import datetime
from typing import Optional, List
from uuid import UUID, uuid4
from sqlmodel import SQLModel, Field, Relationship
from enum import Enum

class PrescriptionStatus(str, Enum):
    DRAFT = "draft"
    SIGNED = "signed"
    DISPENSED = "dispensed"
    CANCELLED = "cancelled"

class Prescription(SQLModel, table=True):
    __tablename__ = "prescriptions"

    id: UUID = Field(default_factory=uuid4, primary_key=True)
    tenant_id: UUID = Field(index=True, nullable=False)
    patient_id: UUID = Field(index=True, nullable=False)
    encounter_id: Optional[UUID] = Field(default=None, index=True)
    provider_id: UUID = Field(index=True, nullable=False)
    
    status: str = Field(default=PrescriptionStatus.DRAFT)
    notes: Optional[str] = None
    
    created_at: datetime = Field(default_factory=datetime.utcnow)
    updated_at: datetime = Field(default_factory=datetime.utcnow)

    # Relationship
    items: List["PrescriptionItem"] = Relationship(back_populates="prescription", sa_relationship_kwargs={"cascade": "all, delete-orphan"})

class PrescriptionItem(SQLModel, table=True):
    __tablename__ = "prescription_items"

    id: UUID = Field(default_factory=uuid4, primary_key=True)
    prescription_id: UUID = Field(foreign_key="prescriptions.id", nullable=False)
    
    drug_id: Optional[UUID] = Field(default=None, index=True) # Link to Product ID if known
    drug_name: str # Name is always stored for reference even if Product ID changes/deleted
    
    dosage: str
    frequency: str
    duration: str
    quantity: int
    instructions: Optional[str] = None
    
    created_at: datetime = Field(default_factory=datetime.utcnow)
    
    prescription: Prescription = Relationship(back_populates="items")
