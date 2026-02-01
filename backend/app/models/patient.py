from datetime import date, datetime
from typing import Optional, List, Dict
from uuid import UUID, uuid4
from sqlmodel import SQLModel, Field, Relationship, Column
from sqlalchemy.dialects.postgresql import JSONB
from enum import Enum

class GenderEnum(str, Enum):
    male = "male"
    female = "female"
    other = "other"

class Patient(SQLModel, table=True):
    __tablename__ = "patients"

    id: UUID = Field(default_factory=uuid4, primary_key=True)
    tenant_id: UUID = Field(index=True, nullable=False)
    institution_id: Optional[UUID] = Field(default=None, index=True)
    
    mrn: Optional[str] = Field(default=None, index=True)
    first_name: str = Field(index=True)
    last_name: str = Field(index=True)
    date_of_birth: date
    gender: GenderEnum 
    blood_type: Optional[str] = None
    
    email: Optional[str] = Field(default=None, index=True)
    phone: Optional[str] = None
    
    address: Dict = Field(default={}, sa_column=Column(JSONB))
    emergency_contact: Dict = Field(default={}, sa_column=Column(JSONB))
    
    parent_id: Optional[UUID] = None
    is_active: bool = Field(default=True)
    is_deleted: bool = Field(default=False)
    created_at: datetime = Field(default_factory=datetime.utcnow)
    updated_at: datetime = Field(default_factory=datetime.utcnow)

    # Relationships
    medical_history: List["MedicalHistory"] = Relationship(back_populates="patient", sa_relationship_kwargs={"cascade": "all, delete-orphan"})
    allergies: List["Allergy"] = Relationship(back_populates="patient", sa_relationship_kwargs={"cascade": "all, delete-orphan"})
    documents: List["PatientDocument"] = Relationship(back_populates="patient", sa_relationship_kwargs={"cascade": "all, delete-orphan"})


class MedicalHistory(SQLModel, table=True):
    __tablename__ = "medical_history"

    id: UUID = Field(default_factory=uuid4, primary_key=True)
    tenant_id: UUID = Field(index=True, nullable=False)
    patient_id: UUID = Field(foreign_key="patients.id", nullable=False)
    
    type: str 
    description: str
    onset_date: Optional[date] = None
    is_active: bool = Field(default=True)
    
    recorded_by_id: Optional[UUID] = None
    created_at: datetime = Field(default_factory=datetime.utcnow)
    updated_at: datetime = Field(default_factory=datetime.utcnow)

    patient: Patient = Relationship(back_populates="medical_history")


class Allergy(SQLModel, table=True):
    __tablename__ = "allergies"

    id: UUID = Field(default_factory=uuid4, primary_key=True)
    tenant_id: UUID = Field(index=True, nullable=False)
    patient_id: UUID = Field(foreign_key="patients.id", nullable=False)
    
    allergen: str
    reaction: Optional[str] = None
    severity: str
    is_active: bool = Field(default=True)
    
    recorded_by_id: Optional[UUID] = None
    created_at: datetime = Field(default_factory=datetime.utcnow)
    updated_at: datetime = Field(default_factory=datetime.utcnow)

    patient: Patient = Relationship(back_populates="allergies")


class PatientDocument(SQLModel, table=True):
    __tablename__ = "patient_documents"

    id: UUID = Field(default_factory=uuid4, primary_key=True)
    patient_id: UUID = Field(foreign_key="patients.id", nullable=False)
    
    title: str
    file_type: str 
    s3_key: str
    
    uploaded_by: UUID
    uploaded_at: datetime = Field(default_factory=datetime.utcnow)

    patient: Patient = Relationship(back_populates="documents")
