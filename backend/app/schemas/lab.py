from pydantic import BaseModel, Field
from typing import Optional, List, Any
from datetime import datetime
from uuid import UUID
from decimal import Decimal

# Reference Read
class RefLabRangeRead(BaseModel):
    id: UUID
    gender: str
    age_min: int
    age_max: int
    min_value: Optional[Decimal]
    max_value: Optional[Decimal]
    panic_min: Optional[Decimal]
    panic_max: Optional[Decimal]
    class Config:
        from_attributes = True

class RefLabParameterRead(BaseModel):
    id: UUID
    name: str
    unit: Optional[str]
    input_type: str
    ranges: List[RefLabRangeRead] = []
    class Config:
        from_attributes = True

class RefLabTestRead(BaseModel):
    id: UUID
    code: str
    name: str
    category: Optional[str]
    parameters: List[RefLabParameterRead] = []
    class Config:
        from_attributes = True

# Order Entry
class LabOrderCreate(BaseModel):
    patient_id: UUID
    encounter_id: Optional[UUID] = None
    clinical_info: Optional[str] = None
    test_ids: List[UUID] # List of RefLabTest IDs

class LabOrderRead(BaseModel):
    id: UUID
    order_number: str
    status: str
    ordered_at: datetime
    # Nested simpler stricture for list
    class Config:
        from_attributes = True

# Result Entry
class ResultValueEntry(BaseModel):
    parameter_id: UUID
    value: str # Can be string, service handles numeric conversion

class ResultEntry(BaseModel):
    values: List[ResultValueEntry]
    notes: Optional[str] = None

# Result Read
class ResultValueRead(BaseModel):
    parameter_id: UUID
    value: str
    value_num: Optional[Decimal]
    flag: Optional[str]
    unit: Optional[str]
    reference_range: Optional[str]
    class Config:
        from_attributes = True

class ResultRead(BaseModel):
    id: UUID
    order_test_id: UUID
    status: str
    values: List[ResultValueRead]
    class Config:
        from_attributes = True

# Extended Order Read with Results (Phase 8)
class LabOrderTestRead(BaseModel):
    id: UUID
    test_id: UUID
    test_code: Optional[str] = None
    test_name: Optional[str] = None
    status: str
    result: Optional[ResultRead] = None
    class Config:
        from_attributes = True

class LabOrderDetailRead(BaseModel):
    id: UUID
    order_number: str
    status: str
    priority: str
    clinical_info: Optional[str]
    patient_id: UUID
    ordered_at: datetime
    order_tests: List[LabOrderTestRead] = []
    class Config:
        from_attributes = True

# Manual Result Entry (no order required)
class ManualResultCreate(BaseModel):
    patient_id: UUID
    test_id: UUID
    performed_at: Optional[datetime] = None
    external_lab: Optional[str] = None
    values: List[ResultValueEntry]
    notes: Optional[str] = None

# PDF Export Options
class LabPdfExportRequest(BaseModel):
    result_ids: Optional[List[UUID]] = None  # If empty, export all
