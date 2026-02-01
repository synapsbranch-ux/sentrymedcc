from fastapi import APIRouter, Depends, HTTPException, Body, Path, Request, Response
from sqlmodel import Session, select
from uuid import UUID
from typing import List, Optional

from app.api.deps import get_db, get_current_user
from app.core.middleware import PermissionGuard
from app.models.user import SysUser
from app.schemas.lab import (
    LabOrderCreate, LabOrderRead, ResultEntry, ResultRead, RefLabTestRead,
    LabOrderDetailRead, ManualResultCreate
)
from app.services.lab_service import LabService
from app.models.lab import RefLabTest

router = APIRouter()

@router.get("/reference/tests", response_model=List[RefLabTestRead])
def get_lab_catalog(
    request: Request,
    db: Session = Depends(get_db),
    current_user: SysUser = Depends(PermissionGuard(required_permissions=["lab:orders:view"]))
):
    # Ensure seed
    service = LabService(db)
    service.seed_lab_references()
    
    return db.exec(select(RefLabTest)).all()

@router.post("/orders", response_model=LabOrderRead)
def create_lab_order(
    request: Request,
    data: LabOrderCreate,
    db: Session = Depends(get_db),
    current_user: SysUser = Depends(PermissionGuard(required_permissions=["lab:orders:create"]))
):
    service = LabService(db)
    return service.create_order(request.state.tenant_id, current_user.id, data)

@router.get("/orders/{order_test_id}/entry-form")
def get_entry_form(
    order_test_id: UUID,
    request: Request,
    db: Session = Depends(get_db),
    current_user: SysUser = Depends(PermissionGuard(required_permissions=["lab:orders:view"]))
):
    service = LabService(db)
    return service.get_order_entry_schema(order_test_id)

@router.post("/orders/{order_test_id}/results", response_model=ResultRead)
def enter_results(
    order_test_id: UUID,
    request: Request,
    data: ResultEntry,
    db: Session = Depends(get_db),
    current_user: SysUser = Depends(PermissionGuard(required_permissions=["lab:results:enter"]))
):
    service = LabService(db)
    return service.enter_results(request.state.tenant_id, current_user.id, order_test_id, data)

@router.get("/orders", response_model=List[LabOrderRead])
def list_orders(
    request: Request,
    patient_id: Optional[UUID] = None,
    status: Optional[str] = None,
    db: Session = Depends(get_db),
    current_user: SysUser = Depends(PermissionGuard(required_permissions=["lab:orders:view"]))
):
    """List lab orders with optional filters."""
    service = LabService(db)
    return service.list_orders(request.state.tenant_id, patient_id, status)

@router.get("/orders/{order_id}", response_model=LabOrderDetailRead)
def get_order(
    order_id: UUID,
    request: Request,
    db: Session = Depends(get_db),
    current_user: SysUser = Depends(PermissionGuard(required_permissions=["lab:orders:view"]))
):
    """Get detailed lab order with all tests and results."""
    service = LabService(db)
    return service.get_order(request.state.tenant_id, order_id)

@router.post("/orders/{order_id}/collect", response_model=LabOrderRead)
def collect_sample(
    order_id: UUID,
    request: Request,
    db: Session = Depends(get_db),
    current_user: SysUser = Depends(PermissionGuard(required_permissions=["lab:orders:collect"]))
):
    """Mark sample as collected (phlebotomy workflow)."""
    service = LabService(db)
    return service.collect_sample(request.state.tenant_id, current_user.id, order_id)

@router.post("/orders/{order_test_id}/validate", response_model=ResultRead)
def validate_results(
    order_test_id: UUID,
    request: Request,
    db: Session = Depends(get_db),
    current_user: SysUser = Depends(PermissionGuard(required_permissions=["lab:results:validate"]))
):
    """Validate lab results (supervisor approval)."""
    service = LabService(db)
    return service.validate_results(request.state.tenant_id, current_user.id, order_test_id)

@router.post("/results/manual", response_model=ResultRead)
def create_manual_result(
    request: Request,
    data: ManualResultCreate,
    db: Session = Depends(get_db),
    current_user: SysUser = Depends(PermissionGuard(required_permissions=["lab:results:enter"]))
):
    """Create lab result without order workflow (external/manual entry)."""
    service = LabService(db)
    return service.create_manual_result(request.state.tenant_id, current_user.id, data)

@router.get("/patients/{patient_id}/history/pdf")
def get_patient_lab_history_pdf(
    patient_id: UUID,
    request: Request,
    result_ids: Optional[str] = None,
    db: Session = Depends(get_db),
    current_user: SysUser = Depends(PermissionGuard(required_permissions=["lab:results:view"]))
):
    """Download lab history as PDF. Optionally filter by result_ids (comma-separated)."""
    service = LabService(db)
    ids = None
    if result_ids:
        try:
            ids = [UUID(id.strip()) for id in result_ids.split(",")]
        except ValueError:
            pass # Ignore invalid UUIDs
    
    pdf_bytes = service.generate_patient_lab_pdf(request.state.tenant_id, patient_id, ids, current_user.id)
    return Response(
        content=pdf_bytes,
        media_type="application/pdf",
        headers={"Content-Disposition": f"attachment; filename=lab_history_{patient_id}.pdf"}
    )
