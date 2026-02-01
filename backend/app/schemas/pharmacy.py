from pydantic import BaseModel, Field
from typing import Optional, List
from datetime import datetime
from uuid import UUID
from decimal import Decimal

# Search Result
class ProductSearchRead(BaseModel):
    id: UUID
    sku: str
    name: str
    sell_price_cents: int
    stock_level_total: int
    class Config:
        from_attributes = True

# Sale Entry
class SaleItemEntry(BaseModel):
    product_id: UUID
    quantity: int

class SaleCheckout(BaseModel):
    items: List[SaleItemEntry]
    payment_method: str = "Cash"
    buyer_name: Optional[str] = "Walk-in"

# Sale Receipt
class SaleItemRead(BaseModel):
    product_name: str
    quantity: int
    unit_price: Decimal
    subtotal: Decimal
    class Config:
        from_attributes = True

class SaleReceipt(BaseModel):
    id: UUID
    sold_at: datetime
    buyer_name: Optional[str]
    total_amount: Decimal
    items: List[SaleItemRead]
    class Config:
        from_attributes = True

# Dispense Queue - Prescriptions pending dispensing
class DispenseQueueItem(BaseModel):
    prescription_id: UUID
    patient_id: UUID
    patient_name: str
    provider_name: str
    item_count: int
    created_at: datetime
    status: str

# Dispensation history - Past dispensing records
class DispensationRecord(BaseModel):
    prescription_id: UUID
    patient_name: str
    dispensed_by_id: UUID
    dispensed_at: datetime
    item_count: int
    notes: Optional[str] = None

# Sales history read
class SalesHistoryRead(BaseModel):
    id: UUID
    sold_at: datetime
    buyer_name: Optional[str]
    total_amount: Decimal
    payment_method: str
    item_count: int
    sold_by_id: UUID

