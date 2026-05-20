from fastapi import APIRouter, Depends, HTTPException, Response, Path
from sqlmodel import Session
from uuid import UUID
from typing import List, Optional
from starlette.requests import Request

from app.api.deps import get_db, get_current_user
from app.core.middleware import PermissionGuard
from app.models.user import SysUser
from app.schemas.billing import InvoiceCreate, InvoiceRead, PaymentCreate, PaymentRead
from app.services.billing_service import BillingService

router = APIRouter()

@router.post("/", response_model=InvoiceRead)
def create_invoice(
    request: Request,
    data: InvoiceCreate,
    db: Session = Depends(get_db),
    current_user: SysUser = Depends(PermissionGuard(required_permissions=["billing:invoices:create"]))
):
    service = BillingService(db)
    return service.create_invoice(request.state.tenant_id, current_user.id, data)

@router.get("/{id}", response_model=InvoiceRead)
def get_invoice(
    id: UUID,
    request: Request,
    db: Session = Depends(get_db),
    current_user: SysUser = Depends(PermissionGuard(required_permissions=["billing:invoices:list"]))
):
    service = BillingService(db)
    return service.get_invoice(request.state.tenant_id, id)

@router.post("/{id}/payment", response_model=InvoiceRead)
def record_payment(
    id: UUID,
    request: Request,
    data: PaymentCreate,
    db: Session = Depends(get_db),
    current_user: SysUser = Depends(PermissionGuard(required_permissions=["billing:payments:record"]))
):
    service = BillingService(db)
    return service.record_payment(request.state.tenant_id, current_user.id, id, data)

@router.get("/{id}/pdf")
def get_invoice_pdf(
    id: UUID,
    request: Request,
    db: Session = Depends(get_db),
    current_user: SysUser = Depends(PermissionGuard(required_permissions=["billing:invoices:list"]))
):
    service = BillingService(db)
    pdf_content = service.generate_pdf(request.state.tenant_id, id)
    return Response(content=pdf_content, media_type="application/pdf", headers={"Content-Disposition": "attachment; filename=invoice.pdf"})

@router.get("/", response_model=List[InvoiceRead])
def list_invoices(
    request: Request,
    patient_id: Optional[UUID] = None,
    status: Optional[str] = None,
    current_user: SysUser = Depends(PermissionGuard(required_permissions=["billing:invoices:list"])),
    session: Session = Depends(get_db)
):
    service = BillingService(session)
    return service.list_invoices(request.state.tenant_id, patient_id, status)

@router.post("/{id}/issue", response_model=InvoiceRead)
def issue_invoice(
    id: UUID,
    request: Request,
    current_user: SysUser = Depends(PermissionGuard(required_permissions=["billing:invoices:create"])),
    session: Session = Depends(get_db)
):
    service = BillingService(session)
    return service.issue_invoice(request.state.tenant_id, id)

@router.post("/{id}/void", response_model=InvoiceRead)
def void_invoice(
    id: UUID,
    request: Request,
    current_user: SysUser = Depends(PermissionGuard(required_permissions=["billing:invoices:void"])),
    session: Session = Depends(get_db)
):
    service = BillingService(session)
    return service.void_invoice(request.state.tenant_id, id)

@router.get("/{id}/payments", response_model=List[PaymentRead])
def get_payments(
    id: UUID,
    request: Request,
    current_user: SysUser = Depends(PermissionGuard(required_permissions=["billing:invoices:list"])),
    session: Session = Depends(get_db)
):
    service = BillingService(session)
    return service.get_payments(request.state.tenant_id, id)

@router.get("/payments", response_model=List[PaymentRead])
def list_all_payments(
    request: Request,
    patient_id: Optional[UUID] = None,
    limit: int = 50,
    current_user: SysUser = Depends(PermissionGuard(required_permissions=["billing:invoices:list"])),
    session: Session = Depends(get_db)
):
    """List all recent payments across all invoices for this tenant."""
    service = BillingService(session)
    return service.list_payments(request.state.tenant_id, patient_id, limit)
