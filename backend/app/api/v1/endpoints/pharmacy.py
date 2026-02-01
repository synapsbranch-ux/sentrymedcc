from fastapi import APIRouter, Depends, HTTPException, Body, Query
from sqlmodel import Session
from uuid import UUID
from typing import List, Optional
from starlette.requests import Request

from app.api.deps import get_db, get_current_user
from app.core.middleware import PermissionGuard
from app.models.user import SysUser
from app.schemas.pharmacy import (
    SaleCheckout, SaleReceipt, ProductSearchRead,
    DispenseQueueItem, DispensationRecord, SalesHistoryRead
)
from app.services.pharmacy_service import PharmacyService

router = APIRouter()

@router.get("/products/search", response_model=List[ProductSearchRead])
def search_products(
    request: Request,
    q: str,
    db: Session = Depends(get_db),
    current_user: SysUser = Depends(PermissionGuard(required_permissions=["pharmacy:dispense"]))
):
    service = PharmacyService(db)
    return service.search_products(request.state.tenant_id, q)

@router.post("/pos/checkout", response_model=SaleReceipt)
def pos_checkout(
    request: Request,
    data: SaleCheckout,
    db: Session = Depends(get_db),
    current_user: SysUser = Depends(PermissionGuard(required_permissions=["pharmacy:pos:sell"]))
):
    service = PharmacyService(db)
    return service.process_otc_sale(request.state.tenant_id, current_user.id, data)

@router.get("/queue", response_model=List[DispenseQueueItem])
def get_dispense_queue(
    request: Request,
    db: Session = Depends(get_db),
    current_user: SysUser = Depends(PermissionGuard(required_permissions=["pharmacy:dispense"]))
):
    """Get queue of prescriptions pending dispensing."""
    service = PharmacyService(db)
    return service.get_dispense_queue(request.state.tenant_id)

@router.get("/dispensations", response_model=List[DispensationRecord])
def get_dispensations(
    request: Request,
    patient_id: Optional[UUID] = None,
    skip: int = Query(0, ge=0),
    limit: int = Query(50, ge=1, le=100),
    db: Session = Depends(get_db),
    current_user: SysUser = Depends(PermissionGuard(required_permissions=["pharmacy:dispense"]))
):
    """Get dispensation history, optionally filtered by patient."""
    service = PharmacyService(db)
    return service.get_dispensations(request.state.tenant_id, patient_id, skip, limit)

@router.get("/pos/sales", response_model=List[SalesHistoryRead])
def get_sales_history(
    request: Request,
    skip: int = Query(0, ge=0),
    limit: int = Query(50, ge=1, le=100),
    db: Session = Depends(get_db),
    current_user: SysUser = Depends(PermissionGuard(required_permissions=["pharmacy:pos:sell"]))
):
    """Get OTC sales history."""
    service = PharmacyService(db)
    return service.get_sales_history(request.state.tenant_id, skip, limit)

