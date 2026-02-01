from pydantic import BaseModel, Field
from typing import Optional, List
from datetime import datetime
from uuid import UUID

class PrescriptionItemBase(BaseModel):
    drug_id: Optional[UUID] = None
    drug_name: str
    dosage: str
    frequency: str
    duration: str
    quantity: int
    instructions: Optional[str] = None

class PrescriptionItemCreate(PrescriptionItemBase):
    pass

class PrescriptionItemRead(PrescriptionItemBase):
    id: UUID
    class Config:
        from_attributes = True

class PrescriptionCreate(BaseModel):
    patient_id: UUID
    encounter_id: Optional[UUID] = None
    notes: Optional[str] = None
    items: List[PrescriptionItemCreate]

class PrescriptionRead(BaseModel):
    id: UUID
    status: str
    created_at: datetime
    provider_id: UUID
    items: List[PrescriptionItemRead] = []
    
    class Config:
        from_attributes = True

class DrugReference(BaseModel):
    id: UUID
    name: str
    sku: Optional[str] = None
    category: Optional[str] = None
    sell_price_cents: int

    class Config:
        from_attributes = True
