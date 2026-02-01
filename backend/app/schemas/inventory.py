from pydantic import BaseModel, Field
from typing import Optional, List
from datetime import datetime, date
from uuid import UUID

# Product
class ProductBase(BaseModel):
    sku: str
    name: str
    category: Optional[str]
    unit: Optional[str]
    reorder_level: int = 0
    requires_prescription: bool = False
    cost_price_cents: int = 0
    sell_price_cents: int = 0

class ProductCreate(ProductBase):
    pass

class ProductRead(ProductBase):
    id: UUID
    is_active: bool
    stock_level_total: Optional[int] = None # Aggregate computed
    class Config:
        from_attributes = True

# Stock Adjustment
class StockAdjustment(BaseModel):
    lot_id: Optional[UUID] = None # If updating specific lot
    product_id: UUID
    quantity_delta: int
    reason: str
    batch_number: Optional[str] = None # Required if creating new lot (delta > 0 and no lot_id)
    expiry_date: Optional[date] = None

# Dispense Request
class DispenseRequest(BaseModel):
    prescription_id: UUID

class ProductUpdate(BaseModel):
    name: Optional[str] = None
    sku: Optional[str] = None
    category: Optional[str] = None
    unit: Optional[str] = None
    reorder_level: Optional[int] = None
    sell_price_cents: Optional[int] = None
    cost_price_cents: Optional[int] = None
    requires_prescription: Optional[bool] = None

class StockReceive(BaseModel):
    product_id: UUID
    quantity: int
    batch_number: str
    expiry_date: Optional[date] = None
    cost_per_unit_cents: Optional[int] = None

class StockMovementRead(BaseModel):
    id: UUID
    lot_id: UUID
    type: str
    quantity: int
    reason: Optional[str] = None
    reference_type: Optional[str] = None
    performed_by_id: UUID
    created_at: datetime
    
    class Config:
        from_attributes = True

class StockLevelRead(BaseModel):
    product_id: UUID
    product_name: str
    sku: Optional[str] = None
    total_quantity: int
    batches: List[dict] = []
