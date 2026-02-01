from uuid import UUID
from datetime import datetime
from typing import List
from pydantic import BaseModel

class DocumentRead(BaseModel):
    id: UUID
    document_type: str
    reference_id: UUID
    reference_type: str
    version: int
    is_current: bool
    file_name: str
    file_size_bytes: int
    title: str
    generated_at: datetime
    
    class Config:
        from_attributes = True

class DocumentVersionHistory(BaseModel):
    current: DocumentRead
    history: List[DocumentRead]
