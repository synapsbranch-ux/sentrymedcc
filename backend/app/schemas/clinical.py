from pydantic import BaseModel, Field
from typing import Optional, List
from datetime import datetime
from uuid import UUID
from decimal import Decimal

# --- Vitals ---
class VitalSignBase(BaseModel):
    bp_systolic: Optional[int] = None
    bp_diastolic: Optional[int] = None
    heart_rate: Optional[int] = None
    temperature_c: Optional[float] = None
    height_cm: Optional[int] = None
    weight_kg: Optional[Decimal] = None
    spo2: Optional[int] = None

class VitalSignCreate(VitalSignBase):
    pass

class VitalSignRead(VitalSignBase):
    id: UUID
    bmi: Optional[Decimal] = None
    recorded_at: datetime
    class Config:
        from_attributes = True

# --- Diagnosis ---
class DiagnosisBase(BaseModel):
    icd10_code: str
    description: str
    type: str = "primary"
    status: str = "active"

class DiagnosisCreate(DiagnosisBase):
    pass

class DiagnosisRead(DiagnosisBase):
    id: UUID
    diagnosed_at: datetime
    class Config:
        from_attributes = True

# --- Encounter ---
class EncounterBase(BaseModel):
    patient_id: UUID
    provider_id: UUID
    appointment_id: Optional[UUID] = None
    encounter_type: str = "outpatient"
    chief_complaint: str

class EncounterCreate(EncounterBase):
    pass

class EncounterUpdateSOAP(BaseModel):
    chief_complaint: Optional[str] = None
    subjective: Optional[str] = None
    objective: Optional[str] = None
    assessment: Optional[str] = None
    plan: Optional[str] = None
    billing_code: Optional[str] = None

class EncounterUpdate(BaseModel):
    encounter_type: Optional[str] = None
    chief_complaint: Optional[str] = None
    subjective: Optional[str] = None
    objective: Optional[str] = None
    assessment: Optional[str] = None
    plan: Optional[str] = None
    billing_code: Optional[str] = None
    status: Optional[str] = None
    started_at: Optional[datetime] = None
    ended_at: Optional[datetime] = None

class EncounterRead(EncounterBase):
    id: UUID
    status: str
    subjective: Optional[str]
    objective: Optional[str]
    assessment: Optional[str]
    plan: Optional[str]
    billing_code: Optional[str]
    started_at: datetime
    ended_at: Optional[datetime]
    vital_signs: List[VitalSignRead] = []
    diagnoses: List[DiagnosisRead] = []
    
    class Config:
        from_attributes = True
