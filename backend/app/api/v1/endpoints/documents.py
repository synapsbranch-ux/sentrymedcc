from fastapi import APIRouter, Depends, Request, Response, HTTPException
from typing import List, Optional
from uuid import UUID
from sqlmodel import Session

from app.api.deps import get_db
from app.models.user import SysUser
from app.core.middleware import PermissionGuard
from app.schemas.document import DocumentRead
from app.services.document_service import DocumentService
from app.core.storage import get_storage

router = APIRouter()

@router.get("/", response_model=List[DocumentRead])
def list_documents(
    request: Request,
    patient_id: Optional[UUID] = None,
    document_type: Optional[str] = None,
    db: Session = Depends(get_db),
    current_user: SysUser = Depends(PermissionGuard(required_permissions=["documents:view"]))
):
    """List all generated documents, optionally filtered."""
    service = DocumentService(db, get_storage())
    if patient_id:
        return service.list_patient_documents(request.state.tenant_id, patient_id, document_type)
    # List all for tenant
    return service.list_all(request.state.tenant_id, document_type)

@router.get("/{document_id}/download")
def download_document(
    document_id: UUID,
    request: Request,
    db: Session = Depends(get_db),
    current_user: SysUser = Depends(PermissionGuard(required_permissions=["documents:view"]))
):
    """Download a specific document version."""
    service = DocumentService(db, get_storage())
    try:
        doc = service.get_by_id(request.state.tenant_id, document_id)
        content = service.get_document_content(doc)
        return Response(
            content=content,
            media_type="application/pdf",
            headers={"Content-Disposition": f"attachment; filename={doc.file_name}"}
        )
    except KeyError:
        raise HTTPException(status_code=404, detail="Document not found")

@router.get("/{reference_id}/versions", response_model=List[DocumentRead])
def get_document_versions(
    reference_id: UUID,
    request: Request,
    db: Session = Depends(get_db),
    current_user: SysUser = Depends(PermissionGuard(required_permissions=["documents:view"]))
):
    """Get version history for a document."""
    service = DocumentService(db, get_storage())
    return service.get_version_history(request.state.tenant_id, reference_id)
