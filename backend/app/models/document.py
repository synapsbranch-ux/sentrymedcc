from datetime import datetime
from typing import Optional
from uuid import UUID, uuid4
from sqlmodel import SQLModel, Field
from enum import Enum

class DocumentType(str, Enum):
    LAB_REPORT = "lab_report"
    PRESCRIPTION = "prescription"
    INVOICE = "invoice"
    LAB_HISTORY = "lab_history"
    MEDICAL_RECORD = "medical_record"

class GeneratedDocument(SQLModel, table=True):
    __tablename__ = "generated_documents"
    
    id: UUID = Field(default_factory=uuid4, primary_key=True)
    tenant_id: UUID = Field(index=True, nullable=False)
    
    # Document Type & Reference
    document_type: str = Field(index=True)  # DocumentType enum
    reference_id: UUID = Field(index=True)  # ID of related entity (invoice_id, result_id, etc.)
    reference_type: str  # "invoice", "lab_result", "prescription", "patient"
    
    # Versioning
    version: int = Field(default=1)
    is_current: bool = Field(default=True, index=True)
    supersedes_id: Optional[UUID] = Field(default=None, foreign_key="generated_documents.id")
    
    # File Storage
    file_name: str  # e.g. "invoice_INV-123_v1.pdf"
    file_path: str  # S3 key or local path
    file_size_bytes: int
    content_hash: str  # SHA256 for integrity verification
    
    # Metadata
    title: str  # Human-readable title
    description: Optional[str] = None
    
    # Audit Trail
    generated_by_id: UUID
    generated_at: datetime = Field(default_factory=datetime.utcnow)
    
    # Optional: Patient link for quick queries
    patient_id: Optional[UUID] = Field(default=None, index=True)
