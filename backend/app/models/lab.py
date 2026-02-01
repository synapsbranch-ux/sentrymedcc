from datetime import datetime
from typing import Optional, List
from uuid import UUID, uuid4
from sqlmodel import SQLModel, Field, Relationship
from enum import Enum
from decimal import Decimal

# Enums
class LabOrderStatus(str, Enum):
    ORDERED = "ordered"
    COLLECTED = "collected"
    RECEIVED = "received"
    VERIFIED = "verified"
    CANCELLED = "cancelled"

class ResultFlag(str, Enum):
    NORMAL = "normal"
    HIGH = "high"
    LOW = "low"
    PANIC_HIGH = "panic_high"
    PANIC_LOW = "panic_low"
    ABNORMAL = "abnormal" # For non-numeric

# Reference Models
class RefLabTest(SQLModel, table=True):
    __tablename__ = "ref_lab_tests"
    id: UUID = Field(default_factory=uuid4, primary_key=True)
    code: str = Field(index=True, unique=True)
    name: str
    category: Optional[str] = None
    sample_type_code: Optional[str] = None
    loinc_code: Optional[str] = None
    created_at: datetime = Field(default_factory=datetime.utcnow)
    
    parameters: List["RefLabParameter"] = Relationship(back_populates="test")

class RefLabParameter(SQLModel, table=True):
    __tablename__ = "ref_lab_parameters"
    id: UUID = Field(default_factory=uuid4, primary_key=True)
    test_id: UUID = Field(foreign_key="ref_lab_tests.id", nullable=False)
    name: str # e.g. Hemoglobin
    unit: Optional[str] = None
    input_type: str = Field(default="numeric") # numeric, select, text
    
    # Old simple strings, kept for backward compat or quick ref
    reference_range_male: Optional[str] = None 
    reference_range_female: Optional[str] = None
    
    test: RefLabTest = Relationship(back_populates="parameters")
    ranges: List["RefLabRange"] = Relationship(back_populates="parameter")

class RefLabRange(SQLModel, table=True):
    __tablename__ = "ref_lab_ranges"
    id: UUID = Field(default_factory=uuid4, primary_key=True)
    parameter_id: UUID = Field(foreign_key="ref_lab_parameters.id", nullable=False)
    
    gender: str = "both" # male, female, both
    age_min: int = 0 # Days or Years? Usually Years for adults, but pediatric needs more detail. Assume Years for MVP requirement "age_min, age_max".
    age_max: int = 120
    
    min_value: Optional[Decimal] = Field(default=None, max_digits=10, decimal_places=2)
    max_value: Optional[Decimal] = Field(default=None, max_digits=10, decimal_places=2)
    panic_min: Optional[Decimal] = Field(default=None, max_digits=10, decimal_places=2)
    panic_max: Optional[Decimal] = Field(default=None, max_digits=10, decimal_places=2)
    
    parameter: RefLabParameter = Relationship(back_populates="ranges")

# Clinical Data Models
class LabOrder(SQLModel, table=True):
    __tablename__ = "lab_orders"
    id: UUID = Field(default_factory=uuid4, primary_key=True)
    tenant_id: UUID = Field(index=True, nullable=False)
    patient_id: UUID = Field(index=True, nullable=False)
    encounter_id: Optional[UUID] = Field(default=None, index=True)
    
    order_number: str = Field(index=True)
    status: str = Field(default=LabOrderStatus.ORDERED)
    priority: str = "routine"
    clinical_info: Optional[str] = None
    
    ordered_by_id: UUID
    collected_at: Optional[datetime] = None
    collected_by_id: Optional[UUID] = Field(default=None, foreign_key="sys_users.id")
    ordered_at: datetime = Field(default_factory=datetime.utcnow)
    created_at: datetime = Field(default_factory=datetime.utcnow)
    
    order_tests: List["LabOrderTest"] = Relationship(back_populates="order")

class LabOrderTest(SQLModel, table=True):
    __tablename__ = "lab_order_tests"
    id: UUID = Field(default_factory=uuid4, primary_key=True)
    order_id: UUID = Field(foreign_key="lab_orders.id", nullable=False)
    test_id: UUID = Field(foreign_key="ref_lab_tests.id", nullable=False) # Link to Ref
    
    status: str = Field(default="pending")
    
    order: LabOrder = Relationship(back_populates="order_tests")
    result: Optional["LabResult"] = Relationship(back_populates="order_test")

class LabResult(SQLModel, table=True):
    __tablename__ = "lab_results"
    id: UUID = Field(default_factory=uuid4, primary_key=True)
    tenant_id: UUID = Field(index=True, nullable=False)
    
    order_test_id: UUID = Field(foreign_key="lab_order_tests.id", nullable=False)
    
    status: str = "final" # preliminary, final
    validated_by_id: Optional[UUID] = None
    validated_at: Optional[datetime] = None
    notes: Optional[str] = None
    
    order_test: LabOrderTest = Relationship(back_populates="result")
    values: List["LabResultValue"] = Relationship(back_populates="result", sa_relationship_kwargs={"cascade": "all, delete-orphan"})

class LabResultValue(SQLModel, table=True):
    __tablename__ = "lab_result_values"
    id: UUID = Field(default_factory=uuid4, primary_key=True)
    result_id: UUID = Field(foreign_key="lab_results.id", nullable=False)
    parameter_id: UUID = Field(foreign_key="ref_lab_parameters.id", nullable=False)
    
    value: str # Original string value
    value_num: Optional[Decimal] = Field(default=None, max_digits=10, decimal_places=2)
    
    unit: Optional[str] = None
    reference_range: Optional[str] = None # Snapshot of range at time of result
    flag: Optional[str] = Field(default=ResultFlag.NORMAL)
    
    result: LabResult = Relationship(back_populates="values")
