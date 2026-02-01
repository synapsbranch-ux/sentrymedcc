from fastapi import APIRouter, Depends, HTTPException, Query
from sqlmodel import Session
from uuid import UUID
from typing import List, Optional
from starlette.requests import Request

from app.api.deps import get_db, get_current_user
from app.core.middleware import PermissionGuard
from app.models.user import SysUser
from app.schemas.claims import (
    ClaimCreate, ClaimRead, ClaimUpdate, ClaimStatusUpdate, ClaimListItem
)
from app.services.claims_service import ClaimsService

router = APIRouter()

@router.post("/", response_model=ClaimRead)
def create_claim(
    request: Request,
    data: ClaimCreate,
    db: Session = Depends(get_db),
    current_user: SysUser = Depends(PermissionGuard(required_permissions=["billing:claims:create"]))
):
    """Create a new insurance claim."""
    service = ClaimsService(db)
    return service.create_claim(request.state.tenant_id, current_user.id, data)

@router.get("/", response_model=List[ClaimListItem])
def list_claims(
    request: Request,
    patient_id: Optional[UUID] = None,
    status: Optional[str] = None,
    skip: int = Query(0, ge=0),
    limit: int = Query(50, ge=1, le=100),
    db: Session = Depends(get_db),
    current_user: SysUser = Depends(PermissionGuard(required_permissions=["billing:claims:view"]))
):
    """List insurance claims with optional filters."""
    service = ClaimsService(db)
    return service.list_claims(request.state.tenant_id, patient_id, status, skip, limit)

@router.get("/{claim_id}", response_model=ClaimRead)
def get_claim(
    claim_id: UUID,
    request: Request,
    db: Session = Depends(get_db),
    current_user: SysUser = Depends(PermissionGuard(required_permissions=["billing:claims:view"]))
):
    """Get a specific insurance claim."""
    service = ClaimsService(db)
    return service.get_claim(request.state.tenant_id, claim_id)

@router.put("/{claim_id}", response_model=ClaimRead)
def update_claim(
    claim_id: UUID,
    data: ClaimUpdate,
    request: Request,
    db: Session = Depends(get_db),
    current_user: SysUser = Depends(PermissionGuard(required_permissions=["billing:claims:edit"]))
):
    """Update an insurance claim (only draft or pending)."""
    service = ClaimsService(db)
    return service.update_claim(request.state.tenant_id, claim_id, data)

@router.patch("/{claim_id}/status", response_model=ClaimRead)
def update_claim_status(
    claim_id: UUID,
    data: ClaimStatusUpdate,
    request: Request,
    db: Session = Depends(get_db),
    current_user: SysUser = Depends(PermissionGuard(required_permissions=["billing:claims:edit"]))
):
    """Update claim status with validation."""
    service = ClaimsService(db)
    return service.update_status(request.state.tenant_id, claim_id, data)

@router.delete("/{claim_id}")
def delete_claim(
    claim_id: UUID,
    request: Request,
    db: Session = Depends(get_db),
    current_user: SysUser = Depends(PermissionGuard(required_permissions=["billing:claims:delete"]))
):
    """Delete a draft claim."""
    service = ClaimsService(db)
    return service.delete_claim(request.state.tenant_id, claim_id)
