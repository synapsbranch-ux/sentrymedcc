from pydantic import BaseModel, Field
from typing import Optional, List
from datetime import datetime
from uuid import UUID
from decimal import Decimal

# Invoice Item
class InvoiceItemBase(BaseModel):
    service_code: Optional[str] = None
    description: str
    quantity: int = 1
    unit_price: Decimal = Field(default=Decimal("0.00"), max_digits=10, decimal_places=2)

class InvoiceItemCreate(InvoiceItemBase):
    pass

class InvoiceItemRead(InvoiceItemBase):
    id: UUID
    total: Decimal
    class Config:
        from_attributes = True

# Payment
class PaymentCreate(BaseModel):
    amount: Decimal = Field(gt=0, max_digits=10, decimal_places=2)
    method: str
    transaction_ref: Optional[str] = None
    notes: Optional[str] = None

class PaymentRead(BaseModel):
    id: UUID
    invoice_id: UUID
    amount: Decimal
    method: str
    transaction_ref: Optional[str]
    created_at: datetime
    class Config:
        from_attributes = True

# Invoice
class InvoiceCreate(BaseModel):
    patient_id: UUID
    encounter_id: Optional[UUID] = None
    items: List[InvoiceItemCreate]
    due_date: Optional[datetime] = None

class InvoiceRead(BaseModel):
    id: UUID
    invoice_number: str
    status: str
    total_amount: Decimal
    paid_amount: Decimal
    balance_due: Decimal
    due_date: Optional[datetime]
    created_at: datetime
    items: List[InvoiceItemRead] = []
    payments: List[PaymentRead] = []
    
    class Config:
        from_attributes = True
