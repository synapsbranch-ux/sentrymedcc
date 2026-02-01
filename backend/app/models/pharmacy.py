from datetime import datetime
from typing import Optional, List
from uuid import UUID, uuid4
from sqlmodel import SQLModel, Field, Relationship
from decimal import Decimal

class PharmacySale(SQLModel, table=True):
    __tablename__ = "pharmacy_sales"

    id: UUID = Field(default_factory=uuid4, primary_key=True)
    tenant_id: UUID = Field(index=True, nullable=False)
    
    buyer_name: Optional[str] = Field(default="Walk-in")
    total_amount: Decimal = Field(default=Decimal("0.00"), max_digits=10, decimal_places=2)
    payment_method: str = Field(default="Cash")
    
    sold_by_id: UUID
    sold_at: datetime = Field(default_factory=datetime.utcnow)
    created_at: datetime = Field(default_factory=datetime.utcnow)
    updated_at: datetime = Field(default_factory=datetime.utcnow)

    # Relationships
    items: List["PharmacySaleItem"] = Relationship(back_populates="sale", sa_relationship_kwargs={"cascade": "all, delete-orphan"})

class PharmacySaleItem(SQLModel, table=True):
    __tablename__ = "pharmacy_sale_items"

    id: UUID = Field(default_factory=uuid4, primary_key=True)
    sale_id: UUID = Field(foreign_key="pharmacy_sales.id", nullable=False)
    
    product_id: UUID = Field(foreign_key="products.id", nullable=False)
    product_name: str # Snapshot Name
    
    quantity: int
    unit_price: Decimal = Field(default=Decimal("0.00"), max_digits=10, decimal_places=2)
    subtotal: Decimal = Field(default=Decimal("0.00"), max_digits=10, decimal_places=2)
    
    created_at: datetime = Field(default_factory=datetime.utcnow)
    
    sale: PharmacySale = Relationship(back_populates="items")
