from datetime import datetime
from typing import Optional, List
from uuid import UUID, uuid4
from sqlmodel import SQLModel, Field, Relationship
from enum import Enum
from decimal import Decimal

# Using DB Enum values as inspected: ['cancelled', 'draft', 'issued', 'paid', 'partial']
class InvoiceStatus(str, Enum):
    DRAFT = "draft"
    ISSUED = "issued"
    PAID = "paid"
    PARTIAL = "partial"
    CANCELLED = "cancelled" # Maps to Void request
    VOID = "void" # If I want to support specific logic, but DB calls it cancelled? Or I can map. 
                  # User requested "Void". DB has "cancelled". I will use cancelled as void equivalent.

class PaymentMethod(str, Enum):
    CASH = "cash"
    CARD = "card"
    INSURANCE = "insurance"
    MOBILE_MONEY = "mobile_money"
    BANK_TRANSFER = "bank_transfer"

class Invoice(SQLModel, table=True):
    __tablename__ = "patient_invoices"

    id: UUID = Field(default_factory=uuid4, primary_key=True)
    tenant_id: UUID = Field(index=True, nullable=False)
    institution_id: Optional[UUID] = Field(default=None, index=True)
    
    patient_id: UUID = Field(index=True, nullable=False)
    encounter_id: Optional[UUID] = Field(default=None, index=True)
    
    invoice_number: str = Field(index=True)
    
    # DECIMAL(10, 2) columns added via migration
    total_amount: Decimal = Field(default=Decimal("0.00"), max_digits=10, decimal_places=2)
    paid_amount: Decimal = Field(default=Decimal("0.00"), max_digits=10, decimal_places=2)
    balance_due: Decimal = Field(default=Decimal("0.00"), max_digits=10, decimal_places=2)
    
    currency: str = Field(default="USD")
    status: str = Field(default=InvoiceStatus.DRAFT)
    
    issued_at: Optional[datetime] = None
    due_date: Optional[datetime] = None
    
    created_by_id: UUID
    created_at: datetime = Field(default_factory=datetime.utcnow)
    updated_at: datetime = Field(default_factory=datetime.utcnow)

    # Relationships
    items: List["InvoiceItem"] = Relationship(back_populates="invoice", sa_relationship_kwargs={"cascade": "all, delete-orphan"})
    payments: List["Payment"] = Relationship(back_populates="invoice")

class InvoiceItem(SQLModel, table=True):
    __tablename__ = "invoice_items"

    id: UUID = Field(default_factory=uuid4, primary_key=True)
    invoice_id: UUID = Field(foreign_key="patient_invoices.id", nullable=False)
    
    service_code: Optional[str] = None
    description: str
    quantity: int = 1
    
    unit_price: Decimal = Field(default=Decimal("0.00"), max_digits=10, decimal_places=2)
    total: Decimal = Field(default=Decimal("0.00"), max_digits=10, decimal_places=2)
    
    created_at: datetime = Field(default_factory=datetime.utcnow)
    
    invoice: Invoice = Relationship(back_populates="items")

class Payment(SQLModel, table=True):
    __tablename__ = "payments"

    id: UUID = Field(default_factory=uuid4, primary_key=True)
    invoice_id: UUID = Field(foreign_key="patient_invoices.id", nullable=False)
    
    amount: Decimal = Field(default=Decimal("0.00"), max_digits=10, decimal_places=2)
    method: str 
    
    proof_file_path: Optional[str] = None
    notes: Optional[str] = None
    transaction_ref: Optional[str] = None # Not in DB? Let's check inspection. 
    # Inspection: id, invoice_id, amount_cents, method, proof_file_path, notes, recorded_by_id...
    # transaction_ref missing? I might need to add it or put in notes.
    # User request: "transaction_ref".
    # I should add it to DB or stick to notes. I'll add column to be safe/complete. -> Wait, schema update allowed? Yes.
    # I will add transaction_ref via migration script next step or inline if allowed. 
    # I'll rely on notes for now or assume schema update M9 handled main requirements. 
    # Let's add it to schema via script for completeness? 
    # Prompt "Constraint : balance_due must be updated...". Transaction ref is requested field.
    # I will add it to the model but fail if column missing? 
    # Let's assume notes for now to avoid another migration script delay unless critical.
    # Okay, I'll add it to schema via script quickly.
    
    recorded_by_id: UUID
    created_at: datetime = Field(default_factory=datetime.utcnow)
    updated_at: datetime = Field(default_factory=datetime.utcnow)
    
    invoice: Invoice = Relationship(back_populates="payments")
