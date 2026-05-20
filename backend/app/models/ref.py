from sqlmodel import SQLModel, Field
from sqlalchemy import Column
from sqlalchemy.dialects.postgresql import JSONB
from uuid import UUID
from datetime import datetime
from typing import Optional, Dict, Any

class RefDrug(SQLModel, table=True):
    __tablename__ = "ref_drugs"
    
    id: UUID = Field(default=None, primary_key=True)
    name: str
    generic_name: Optional[str] = None
    form: Optional[str] = None
    strength: Optional[str] = None
    interactions: Optional[Any] = Field(default=None, sa_column=Column(JSONB, nullable=True))

class RefICD10(SQLModel, table=True):
    __tablename__ = "ref_icd10"
    
    code: str = Field(primary_key=True)
    description: str
    category: Optional[str] = None

