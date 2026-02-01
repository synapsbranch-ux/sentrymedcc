from fastapi import APIRouter, Depends, Query, Path, HTTPException, Response
from sqlmodel import Session
from uuid import UUID
from datetime import datetime
from typing import List, Optional
from starlette.requests import Request

from app.api.deps import get_db, get_current_user
from app.core.middleware import PermissionGuard
from app.models.user import SysUser
from app.schemas.prescription import (
    PrescriptionCreate, PrescriptionRead, PrescriptionItemCreate, DrugReference
)
from app.services.prescription_service import PrescriptionService

router = APIRouter()

@router.post("/", response_model=PrescriptionRead)
def create_prescription(
    request: Request,
    data: PrescriptionCreate,
    db: Session = Depends(get_db),
    current_user: SysUser = Depends(PermissionGuard(required_permissions=["prescriptions:create"]))
):
    service = PrescriptionService(db)
    return service.create_prescription(request.state.tenant_id, current_user.id, data)

@router.get("/{id}", response_model=PrescriptionRead)
def get_prescription(
    id: UUID,
    request: Request,
    db: Session = Depends(get_db),
    current_user: SysUser = Depends(PermissionGuard(required_permissions=["prescriptions:view"]))
):
    service = PrescriptionService(db)
    return service.get_prescription(request.state.tenant_id, id)

@router.post("/{id}/sign", response_model=PrescriptionRead)
def sign_prescription(
    id: UUID,
    request: Request,
    db: Session = Depends(get_db),
    current_user: SysUser = Depends(PermissionGuard(required_permissions=["prescriptions:sign"]))
):
    service = PrescriptionService(db)
    return service.sign_prescription(request.state.tenant_id, id, ["doctor"])

@router.get("/", response_model=List[PrescriptionRead])
def list_prescriptions(
    request: Request,
    patient_id: Optional[UUID] = None,
    skip: int = 0,
    limit: int = 20,
    current_user: SysUser = Depends(PermissionGuard(required_permissions=["prescriptions:view"])),
    session: Session = Depends(get_db)
):
    """List prescriptions. Roles: DR, NU, PH"""
    service = PrescriptionService(session)
    return service.list_prescriptions(request.state.tenant_id, patient_id, skip, limit)

@router.post("/{id}/items", response_model=dict)
def add_prescription_item(
    id: UUID,
    request: Request,
    data: PrescriptionItemCreate,
    current_user: SysUser = Depends(PermissionGuard(required_permissions=["prescriptions:create"])),
    session: Session = Depends(get_db)
):
    """Add item to draft prescription. Roles: DR"""
    service = PrescriptionService(session)
    item = service.add_item(request.state.tenant_id, id, data)
    return {"status": "added", "id": str(item.id)}

@router.delete("/{id}/items/{iid}")
def remove_prescription_item(
    id: UUID,
    iid: UUID,
    request: Request,
    current_user: SysUser = Depends(PermissionGuard(required_permissions=["prescriptions:create"])),
    session: Session = Depends(get_db)
):
    """Remove item from draft prescription. Roles: DR"""
    service = PrescriptionService(session)
    return service.remove_item(request.state.tenant_id, id, iid)

@router.get("/{id}/pdf")
def get_prescription_pdf(
    id: UUID,
    request: Request,
    current_user: SysUser = Depends(PermissionGuard(required_permissions=["prescriptions:view"])),
    session: Session = Depends(get_db)
):
    """Download prescription as PDF. Roles: DR, NU, PH"""
    service = PrescriptionService(session)
    pdf_bytes = service.generate_pdf(request.state.tenant_id, id)
    return Response(
        content=pdf_bytes,
        media_type="application/pdf",
        headers={"Content-Disposition": f"attachment; filename=prescription_{id}.pdf"}
    )

@router.get("/reference/drugs", response_model=List[DrugReference])
def get_drug_catalog(
    request: Request,
    search: Optional[str] = None,
    current_user: SysUser = Depends(PermissionGuard(required_permissions=["prescriptions:view"])),
    session: Session = Depends(get_db)
):
    """Search drug catalog (products). Roles: DR, NU, PH"""
    service = PrescriptionService(session)
    return service.get_drug_catalog(request.state.tenant_id, search)
