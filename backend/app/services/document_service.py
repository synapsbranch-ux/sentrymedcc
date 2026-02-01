import hashlib
import os
from datetime import datetime
from uuid import UUID
from typing import List, Optional
from sqlmodel import Session, select
from app.models.document import GeneratedDocument
from app.core.storage import StorageBackend

class DocumentService:
    def __init__(self, session: Session, storage: StorageBackend):
        self.session = session
        self.storage = storage
    
    def save_document(
        self,
        tenant_id: UUID,
        document_type: str,
        reference_id: UUID,
        reference_type: str,
        content: bytes,
        title: str,
        generated_by_id: UUID,
        patient_id: Optional[UUID] = None
    ) -> GeneratedDocument:
        """Save a new document, creating a new version if one exists."""
        
        # Check for existing current version
        existing = self.get_current_version(tenant_id, reference_id, document_type)
        version = 1
        
        if existing:
            # Mark old as not current
            existing.is_current = False
            self.session.add(existing)
            version = existing.version + 1
        
        # Generate file path and name
        timestamp = datetime.utcnow().strftime("%Y%m%d_%H%M%S")
        file_name = f"{document_type}_{str(reference_id)[:8]}_v{version}_{timestamp}.pdf"
        # Organization: {tenant_id}/{document_type}/{reference_id}/{file_name}
        file_path = f"{str(tenant_id)}/{document_type}/{str(reference_id)}/{file_name}"
        
        # Calculate hash for integrity
        content_hash = hashlib.sha256(content).hexdigest()
        
        # Save to storage
        stored_path = self.storage.save(file_path, content)
        
        # Create record
        doc = GeneratedDocument(
            tenant_id=tenant_id,
            document_type=document_type,
            reference_id=reference_id,
            reference_type=reference_type,
            version=version,
            is_current=True,
            supersedes_id=existing.id if existing else None,
            file_name=file_name,
            file_path=stored_path,
            file_size_bytes=len(content),
            content_hash=content_hash,
            title=title,
            generated_by_id=generated_by_id,
            patient_id=patient_id
        )
        self.session.add(doc)
        self.session.commit()
        self.session.refresh(doc)
        return doc
    
    def get_by_id(self, tenant_id: UUID, document_id: UUID) -> GeneratedDocument:
        doc = self.session.get(GeneratedDocument, document_id)
        if not doc or doc.tenant_id != tenant_id:
            raise KeyError("Document not found")
        return doc
    
    def get_current_version(
        self, 
        tenant_id: UUID, 
        reference_id: UUID, 
        document_type: str
    ) -> Optional[GeneratedDocument]:
        return self.session.exec(
            select(GeneratedDocument).where(
                GeneratedDocument.tenant_id == tenant_id,
                GeneratedDocument.reference_id == reference_id,
                GeneratedDocument.document_type == document_type,
                GeneratedDocument.is_current == True
            )
        ).first()
    
    def get_version_history(
        self, 
        tenant_id: UUID, 
        reference_id: UUID
    ) -> List[GeneratedDocument]:
        return self.session.exec(
            select(GeneratedDocument).where(
                GeneratedDocument.tenant_id == tenant_id,
                GeneratedDocument.reference_id == reference_id
            ).order_by(GeneratedDocument.version.desc())
        ).all()
    
    def get_document_content(self, doc: GeneratedDocument) -> bytes:
        return self.storage.get(doc.file_path)
    
    def list_all(
        self, 
        tenant_id: UUID, 
        document_type: Optional[str] = None
    ) -> List[GeneratedDocument]:
        stmt = select(GeneratedDocument).where(
            GeneratedDocument.tenant_id == tenant_id,
            GeneratedDocument.is_current == True
        )
        if document_type:
            stmt = stmt.where(GeneratedDocument.document_type == document_type)
        return self.session.exec(stmt.order_by(GeneratedDocument.generated_at.desc())).all()

    def list_patient_documents(
        self, 
        tenant_id: UUID, 
        patient_id: UUID,
        document_type: Optional[str] = None
    ) -> List[GeneratedDocument]:
        stmt = select(GeneratedDocument).where(
            GeneratedDocument.tenant_id == tenant_id,
            GeneratedDocument.patient_id == patient_id,
            GeneratedDocument.is_current == True
        )
        if document_type:
            stmt = stmt.where(GeneratedDocument.document_type == document_type)
        return self.session.exec(stmt.order_by(GeneratedDocument.generated_at.desc())).all()
