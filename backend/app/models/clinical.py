from datetime import datetime
from typing import Optional, List
from uuid import UUID, uuid4
from sqlmodel import SQLModel, Field, Relationship
from enum import Enum
from decimal import Decimal

# DB Enum: ['billed', 'completed', 'in_progress']
class EncounterStatus(str, Enum):
    IN_PROGRESS = "in_progress" # Draft
    COMPLETED = "completed"     # Signed
    BILLED = "billed"

# DB Enum: ['emergency', 'followup', 'outpatient']
class EncounterType(str, Enum):
    EMERGENCY = "emergency"
    FOLLOWUP = "followup"
    OUTPATIENT = "outpatient"

class DiagnosticType(str, Enum):
    PRIMARY = "primary"
    SECONDARY = "secondary"

class DiagnosticStatus(str, Enum):
    ACTIVE = "active"
    RESOLVED = "resolved"

class Encounter(SQLModel, table=True):
    __tablename__ = "encounters"

    id: UUID = Field(default_factory=uuid4, primary_key=True)
    tenant_id: UUID = Field(index=True, nullable=False)
    institution_id: Optional[UUID] = Field(default=None, index=True)
    
    patient_id: UUID = Field(index=True, nullable=False)
    provider_id: UUID = Field(index=True, nullable=False)
    appointment_id: Optional[UUID] = Field(default=None, index=True)
    
    encounter_type: str = Field(default=EncounterType.OUTPATIENT)
    status: str = Field(default=EncounterStatus.IN_PROGRESS)
    
    chief_complaint: Optional[str] = None
    subjective: Optional[str] = None
    objective: Optional[str] = None
    assessment: Optional[str] = None
    plan: Optional[str] = None
    
    billing_code: Optional[str] = None
    
    started_at: datetime = Field(default_factory=datetime.utcnow)
    ended_at: Optional[datetime] = None
    
    created_at: datetime = Field(default_factory=datetime.utcnow)
    updated_at: datetime = Field(default_factory=datetime.utcnow)

    # Relationships
    vital_signs: List["VitalSign"] = Relationship(back_populates="encounter", sa_relationship_kwargs={"cascade": "all, delete-orphan"})
    diagnoses: List["Diagnosis"] = Relationship(back_populates="encounter", sa_relationship_kwargs={"cascade": "all, delete-orphan"})

class VitalSign(SQLModel, table=True):
    __tablename__ = "vital_signs"

    id: UUID = Field(default_factory=uuid4, primary_key=True)
    encounter_id: UUID = Field(foreign_key="encounters.id", nullable=False)
    
    bp_systolic: Optional[int] = None
    bp_diastolic: Optional[int] = None
    heart_rate: Optional[int] = None
    temperature_c: Optional[float] = None
    
    height_cm: Optional[int] = None
    weight_kg: Optional[Decimal] = None
    bmi: Optional[Decimal] = None
    spo2: Optional[int] = None
    
    recorded_at: datetime = Field(default_factory=datetime.utcnow)
    
    encounter: Encounter = Relationship(back_populates="vital_signs")

class Diagnosis(SQLModel, table=True):
    __tablename__ = "diagnoses"

    id: UUID = Field(default_factory=uuid4, primary_key=True)
    tenant_id: UUID = Field(index=True, nullable=False) # Copied from encounter for strict isolation checks
    encounter_id: UUID = Field(foreign_key="encounters.id", nullable=False)
    patient_id: UUID = Field(index=True, nullable=False)
    
    icd10_code: str
    description: Optional[str] = None
    type: str = Field(default=DiagnosticType.PRIMARY)
    status: str = Field(default=DiagnosticStatus.ACTIVE)
    
    diagnosed_by_id: Optional[UUID] = None
    diagnosed_at: datetime = Field(default_factory=datetime.utcnow)
    
    created_at: datetime = Field(default_factory=datetime.utcnow)
    updated_at: datetime = Field(default_factory=datetime.utcnow)
    
    encounter: Encounter = Relationship(back_populates="diagnoses")
