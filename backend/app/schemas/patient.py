from pydantic import BaseModel, EmailStr, Field, field_validator
from typing import Optional, List, Dict, Any
from datetime import date, datetime
from uuid import UUID

# --- Shared Properties ---
class PatientBase(BaseModel):
    first_name: str
    last_name: str
    date_of_birth: date
    gender: str
    email: Optional[EmailStr] = None
    phone: Optional[str] = None
    address: Optional[Dict[str, Any]] = {}
    emergency_contact: Optional[Dict[str, Any]] = {}

# --- API Request Models ---

class PatientCreate(PatientBase):
    mrn: Optional[str] = None

class PatientUpdate(BaseModel):
    first_name: Optional[str] = None
    last_name: Optional[str] = None
    date_of_birth: Optional[date] = None
    gender: Optional[str] = None
    email: Optional[EmailStr] = None
    phone: Optional[str] = None
    address: Optional[Dict[str, Any]] = None
    emergency_contact: Optional[Dict[str, Any]] = None

class HistoryUpdate(BaseModel):
    type: Optional[str] = None
    description: Optional[str] = None
    onset_date: Optional[date] = None
    is_active: Optional[bool] = None

class AllergyUpdate(BaseModel):
    allergen: Optional[str] = None
    reaction: Optional[str] = None
    severity: Optional[str] = None
    is_active: Optional[bool] = None

class HistoryCreate(BaseModel):
    type: str
    description: str
    onset_date: Optional[date] = None
    is_active: bool = True

class AllergyCreate(BaseModel):
    allergen: str
    reaction: Optional[str] = None
    severity: str
    is_active: bool = True

# --- API Response Models ---

class PatientRead(PatientBase):
    id: UUID
    tenant_id: Optional[UUID]
    mrn: Optional[str]
    created_at: datetime
    updated_at: datetime
    age: int = 0 # Default to 0, computed by validator

    class Config:
        from_attributes = True

    @staticmethod
    def calculate_age(born: date) -> int:
        today = date.today()
        return today.year - born.year - ((today.month, today.day) < (born.month, born.day))

    @field_validator("age", mode="before")
    @classmethod
    def compute_age(cls, v: Any, info: Any) -> int:
        # Pydantic v2 info contains 'data'
        data = info.data
        if "date_of_birth" in data and isinstance(data["date_of_birth"], date):
            return cls.calculate_age(data["date_of_birth"])
        return v or 0

class HistoryRead(BaseModel):
    id: UUID
    type: str
    description: str
    onset_date: Optional[date]
    is_active: bool
    created_at: datetime
    recorded_by_id: Optional[UUID]

    class Config:
        from_attributes = True

class AllergyRead(BaseModel):
    id: UUID
    allergen: str
    reaction: Optional[str]
    severity: str
    is_active: bool
    created_at: datetime

    class Config:
        from_attributes = True

class DocumentRead(BaseModel):
    id: UUID
    title: str
    file_type: str
    uploaded_at: datetime
    uploaded_by: UUID
    download_url: Optional[str] = None

    class Config:
        from_attributes = True

# --- Detailed Response ---

class PatientDetail(PatientRead):
    medical_history: List[HistoryRead] = []
    allergies: List[AllergyRead] = []
