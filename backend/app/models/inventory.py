from datetime import datetime, date
from typing import Optional, List
from uuid import UUID, uuid4
from sqlmodel import SQLModel, Field, Relationship
from enum import Enum

class MovementType(str, Enum):
    RECEIVED = "received"
    DISPENSED = "dispensed"
    ADJUSTED = "adjusted"
    EXPIRED = "expired"
    SOLD = "sold"
    TRANSFERRED = "transferred"

class Product(SQLModel, table=True):
    __tablename__ = "products"

    id: UUID = Field(default_factory=uuid4, primary_key=True)
    tenant_id: UUID = Field(index=True, nullable=False)
    
    sku: str = Field(index=True, unique=True) # Ideally unique per tenant, but let's assume global unique for simplicity or per tenant handled by service logic validation
    name: str
    category: Optional[str] = None
    unit: Optional[str] = None
    
    cost_price_cents: int = 0
    sell_price_cents: int = 0
    requires_prescription: bool = False
    
    reorder_level: int = Field(default=0)
    is_active: bool = Field(default=True)
    
    created_at: datetime = Field(default_factory=datetime.utcnow)
    updated_at: datetime = Field(default_factory=datetime.utcnow)
    
    stock: List["InventoryStock"] = Relationship(back_populates="product")

class InventoryStock(SQLModel, table=True):
    __tablename__ = "inventory_stock"

    id: UUID = Field(default_factory=uuid4, primary_key=True)
    product_id: UUID = Field(foreign_key="products.id", nullable=False)
    location_id: Optional[UUID] = None # Optional for now
    
    quantity: int = 0
    batch_number: Optional[str] = None
    expiry_date: Optional[date] = None
    
    product: Product = Relationship(back_populates="stock")

class StockMovement(SQLModel, table=True):
    __tablename__ = "stock_movements"

    id: UUID = Field(default_factory=uuid4, primary_key=True)
    tenant_id: UUID = Field(index=True, nullable=False)
    
    lot_id: UUID = Field(foreign_key="inventory_stock.id", nullable=False) # Maps to InventoryStock ID
    type: str 
    quantity: int # Change quantity (+ or -)
    reason: Optional[str] = None
    
    reference_type: Optional[str] = None # 'prescription', 'order', 'adjustment'
    reference_id: Optional[UUID] = None
    
    performed_by_id: UUID
    
    created_at: datetime = Field(default_factory=datetime.utcnow)
    
    # lot: InventoryStock = Relationship(back_populates="movements")
    # Cannot easily back_populate without cyclic import or string forward ref which might fail in some setups.
    # Let's keep it simple.
