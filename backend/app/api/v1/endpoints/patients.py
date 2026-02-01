from typing import List, Optional
from uuid import UUID
from fastapi import APIRouter, Depends, Query, UploadFile, File, Form, status, HTTPException, Request
from sqlmodel import Session

from app.api.deps import get_db
from app.core.middleware import PermissionGuard
from app.models.user import SysUser
from app.services.patient_service import PatientService
from app.schemas.patient import (
    PatientCreate, PatientRead, PatientDetail, PatientUpdate,
    HistoryCreate, HistoryRead, HistoryUpdate,
    AllergyCreate, AllergyRead, AllergyUpdate, DocumentRead
)

router = APIRouter()

@router.get("/", response_model=List[PatientRead])
def list_patients(
    request: Request,
    skip: int = 0,
    limit: int = 20,
    search: Optional[str] = None,
    current_user: SysUser = Depends(PermissionGuard(required_permissions=["patients:list"])),
    session: Session = Depends(get_db)
):
    """
    List patients for the current tenant.
    Roles: DR, NU, RE, BA
    """
    service = PatientService(session)
    return service.list_patients(
        tenant_id=request.state.tenant_id, 
        skip=skip, 
        limit=limit, 
        query=search
    )

@router.post("/", response_model=PatientRead, status_code=status.HTTP_201_CREATED)
def create_patient(
    request: Request,
    patient_in: PatientCreate,
    current_user: SysUser = Depends(PermissionGuard(required_permissions=["patients:create"])),
    session: Session = Depends(get_db)
):
    """
    Create a new patient. Checks for duplicates. Auto-generates MRN.
    Roles: RE, DR, NU
    """
    service = PatientService(session)
    return service.create_patient(
        tenant_id=request.state.tenant_id,
        data=patient_in
    )

@router.get("/{id}", response_model=PatientDetail)
def get_patient_detail(
    id: UUID,
    request: Request,
    current_user: SysUser = Depends(PermissionGuard(required_permissions=["patients:view"])),
    session: Session = Depends(get_db)
):
    """
    Get full patient profile including history and allergies.
    Roles: DR, NU, RE, BA
    """
    service = PatientService(session)
    return service.get_patient_full(
        tenant_id=request.state.tenant_id,
        patient_id=id
    )

@router.get("/{id}/history", response_model=List[HistoryRead])
def get_patient_history(
    id: UUID,
    request: Request,
    current_user: SysUser = Depends(PermissionGuard(required_permissions=["patients:history:view"])),
    session: Session = Depends(get_db)
):
    """
    Get only medical history.
    Roles: DR, NU
    """
    service = PatientService(session)
    patient = service.get_patient_full(request.state.tenant_id, id)
    return patient.medical_history

@router.post("/{id}/history", response_model=HistoryRead)
def add_patient_history(
    id: UUID,
    request: Request,
    history_in: HistoryCreate,
    current_user: SysUser = Depends(PermissionGuard(required_permissions=["patients:history:edit"])),
    session: Session = Depends(get_db)
):
    """
    Add a medical condition/history record.
    Roles: DR (Strict)
    """
    service = PatientService(session)
    return service.add_history(
        tenant_id=request.state.tenant_id,
        patient_id=id,
        raw_data=history_in,
        author_id=current_user.id
    )

@router.post("/{id}/documents", response_model=DocumentRead)
def upload_patient_document(
    id: UUID,
    request: Request,
    title: str = Form(...),
    file: UploadFile = File(...),
    current_user: SysUser = Depends(PermissionGuard(required_permissions=["patients:view"])), 
    session: Session = Depends(get_db)
):
    """
    Upload a document to S3.
    Roles: DR, NU, RE
    """
    # Double check permission if 'patients:update' is appropriate. 
    # If standard roles have it. 
    # If not, allow implicitly if they have write access. 
    # Using 'patients:update' as proxy for 'add content to patient'.
    PermissionGuard.verify_permission(current_user, "patients:update")

    service = PatientService(session)
    doc = service.upload_document(
        tenant_id=request.state.tenant_id,
        patient_id=id,
        title=title,
        file=file,
        uploader_id=current_user.id
    )
    
    # Inject presigned url for immediate display
    doc_read = DocumentRead.model_validate(doc)
    doc_read.download_url = service.generate_presigned_url(doc.s3_key)
    return doc_read

@router.put("/{id}", response_model=PatientRead)
def update_patient(
    id: UUID,
    request: Request,
    patient_in: PatientUpdate,
    current_user: SysUser = Depends(PermissionGuard(required_permissions=["patients:update"])),
    session: Session = Depends(get_db)
):
    """Update patient information. Roles: DR, NU, RE"""
    service = PatientService(session)
    return service.update_patient(request.state.tenant_id, id, patient_in)

@router.delete("/{id}", status_code=status.HTTP_200_OK)
def delete_patient(
    id: UUID,
    request: Request,
    current_user: SysUser = Depends(PermissionGuard(required_permissions=["patients:delete"])),
    session: Session = Depends(get_db)
):
    """Soft delete patient. Roles: TENANT_ADMIN"""
    service = PatientService(session)
    return service.soft_delete_patient(request.state.tenant_id, id)

@router.put("/{id}/history/{hid}", response_model=HistoryRead)
def update_history(
    id: UUID,
    hid: UUID,
    request: Request,
    history_in: HistoryUpdate,
    current_user: SysUser = Depends(PermissionGuard(required_permissions=["patients:history:edit"])),
    session: Session = Depends(get_db)
):
    """Update medical history record. Roles: DR"""
    service = PatientService(session)
    return service.update_history(request.state.tenant_id, id, hid, history_in)

@router.get("/{id}/allergies", response_model=List[AllergyRead])
def list_allergies(
    id: UUID,
    request: Request,
    current_user: SysUser = Depends(PermissionGuard(required_permissions=["patients:view"])),
    session: Session = Depends(get_db)
):
    """List patient allergies. Roles: DR, NU, RE, BA"""
    service = PatientService(session)
    return service.list_allergies(request.state.tenant_id, id)

@router.post("/{id}/allergies", response_model=AllergyRead, status_code=status.HTTP_201_CREATED)
def add_allergy(
    id: UUID,
    request: Request,
    allergy_in: AllergyCreate,
    current_user: SysUser = Depends(PermissionGuard(required_permissions=["patients:allergies:edit"])),
    session: Session = Depends(get_db)
):
    """Add allergy to patient. Roles: DR, NU"""
    service = PatientService(session)
    return service.add_allergy(request.state.tenant_id, id, allergy_in, current_user.id)

@router.put("/{id}/allergies/{aid}", response_model=AllergyRead)
def update_allergy(
    id: UUID,
    aid: UUID,
    request: Request,
    allergy_in: AllergyUpdate,
    current_user: SysUser = Depends(PermissionGuard(required_permissions=["patients:allergies:edit"])),
    session: Session = Depends(get_db)
):
    """Update allergy. Roles: DR, NU"""
    service = PatientService(session)
    return service.update_allergy(request.state.tenant_id, id, aid, allergy_in)

@router.delete("/{id}/allergies/{aid}", status_code=status.HTTP_200_OK)
def delete_allergy(
    id: UUID,
    aid: UUID,
    request: Request,
    current_user: SysUser = Depends(PermissionGuard(required_permissions=["patients:allergies:edit"])),
    session: Session = Depends(get_db)
):
    """Delete allergy. Roles: DR, NU"""
    service = PatientService(session)
    return service.delete_allergy(request.state.tenant_id, id, aid)

@router.get("/{id}/documents", response_model=List[DocumentRead])
def list_documents(
    id: UUID,
    request: Request,
    current_user: SysUser = Depends(PermissionGuard(required_permissions=["patients:view"])),
    session: Session = Depends(get_db)
):
    """List patient documents. Roles: DR, NU, RE"""
    service = PatientService(session)
    docs = service.list_documents(request.state.tenant_id, id)
    result = []
    for doc in docs:
        dr = DocumentRead.model_validate(doc)
        dr.download_url = service.generate_presigned_url(doc.s3_key)
        result.append(dr)
    return result

@router.get("/{id}/documents/{did}", response_model=DocumentRead)
def get_document(
    id: UUID,
    did: UUID,
    request: Request,
    current_user: SysUser = Depends(PermissionGuard(required_permissions=["patients:view"])),
    session: Session = Depends(get_db)
):
    """Get document with presigned URL. Roles: DR, NU, RE"""
    service = PatientService(session)
    doc = service.get_document(request.state.tenant_id, id, did)
    dr = DocumentRead.model_validate(doc)
    dr.download_url = service.generate_presigned_url(doc.s3_key)
    return dr

@router.delete("/{id}/documents/{did}", status_code=status.HTTP_200_OK)
def delete_document(
    id: UUID,
    did: UUID,
    request: Request,
    current_user: SysUser = Depends(PermissionGuard(required_permissions=["patients:update"])),
    session: Session = Depends(get_db)
):
    """Delete document from S3 and database. Roles: DR, NU, RE"""
    service = PatientService(session)
    return service.delete_document(request.state.tenant_id, id, did)
