from fastapi import APIRouter, Depends, HTTPException, Body, UploadFile, File, Request
from typing import List
from uuid import UUID
from sqlmodel import Session
from app.api.deps import get_db
from app.services.storage_service import storage_service
from app.core.middleware import PermissionGuard
from app.schemas.tenant import TenantCreate, TenantRead, TenantUpdate, TenantStatus, SubscriptionPlan
from app.services.tenant_service import tenant_service
from app.models.user import SysUser

router = APIRouter()

@router.get("/me", response_model=TenantRead)
def get_my_tenant(
    request: Request,
    db: Session = Depends(get_db),
    current_user: SysUser = Depends(PermissionGuard(required_permissions=["tenants:settings:read"]))
):
    """Get the current user's tenant details."""
    tenant_id = request.state.tenant_id
    return tenant_service.get_tenant_by_id(db, tenant_id)

@router.put("/me/settings", response_model=TenantRead)
def update_my_tenant_settings(
    request: Request,
    tenant_in: TenantUpdate,
    db: Session = Depends(get_db),
    current_user: SysUser = Depends(PermissionGuard(required_permissions=["tenants:settings:update"]))
):
    """Update current tenant branding and module settings. Tenant admins only."""
    tenant_id = request.state.tenant_id
    # Only allow settings updates (no status/slug/subscription changes by tenant admin)
    safe_update = TenantUpdate(settings=tenant_in.settings)
    return tenant_service.update_tenant(db, tenant_id, safe_update)


@router.get("/", response_model=List[TenantRead])
def list_tenants(
    skip: int = 0,
    limit: int = 100,
    db: Session = Depends(get_db),
    current_user: SysUser = Depends(PermissionGuard(required_roles=["SUPER_ADMIN"]))
):
    """
    List all tenants (Global View).
    Only SUPER_ADMIN.
    """
    return tenant_service.list_tenants(db, skip, limit)

@router.post("/", response_model=TenantRead)
def create_tenant(
    tenant_in: TenantCreate,
    db: Session = Depends(get_db),
    current_user: SysUser = Depends(PermissionGuard(required_roles=["SUPER_ADMIN"]))
):
    """
    Onboard a new Tenant (SaaS Level).
    Creates Tenant, Institution, and Admin User atomically.
    """
    return tenant_service.create_tenant_full(db, tenant_in)

@router.put("/{tenant_id}/status", response_model=TenantRead)
def update_tenant_status(
    tenant_id: UUID,
    status: TenantStatus = Body(..., embed=True),
    db: Session = Depends(get_db),
    current_user: SysUser = Depends(PermissionGuard(required_roles=["SUPER_ADMIN"]))
):
    """
    Block/Unblock a Tenant globally.
    """
    return tenant_service.toggle_tenant_status(db, tenant_id, status)

@router.post("/{tenant_id}/logo", response_model=dict)
def upload_tenant_logo(
    tenant_id: UUID,
    file: UploadFile = File(...),
    db: Session = Depends(get_db),
    current_user: SysUser = Depends(PermissionGuard(required_roles=["SUPER_ADMIN"]))
):
    """
    Upload tenant logo to S3 and update branding settings.
    """
    url = storage_service.upload_tenant_logo(tenant_id, file)
    tenant_service.update_branding(db, tenant_id, {"logo_url": url})
    return {"logo_url": url}

@router.put("/{tenant_id}/subscription", response_model=TenantRead)
def update_tenant_subscription(
    tenant_id: UUID,
    plan: SubscriptionPlan = Body(..., embed=True),
    db: Session = Depends(get_db),
    current_user: SysUser = Depends(PermissionGuard(required_roles=["SUPER_ADMIN"]))
):
    """
    Update subscription plan.
    Auto-calculates expiration date based on plan duration.
    """
    return tenant_service.update_subscription(db, tenant_id, plan)

@router.post("/{tenant_id}/reset-admin")
def reset_tenant_admin(
    tenant_id: UUID,
    db: Session = Depends(get_db),
    current_user: SysUser = Depends(PermissionGuard(required_roles=["SUPER_ADMIN"]))
):
    """
    Emergency password reset for the Tenant's main admin.
    """
    return tenant_service.reset_admin_password(db, tenant_id)

@router.get("/stats/global")
def get_global_stats(
    db: Session = Depends(get_db),
    current_user: SysUser = Depends(PermissionGuard(required_roles=["SUPER_ADMIN"]))
):
    """
    Get global tenant statistics.
    """
    return tenant_service.get_stats_global(db)

@router.put("/{tenant_id}", response_model=TenantRead)
def update_tenant(
    tenant_id: UUID,
    tenant_in: TenantUpdate,
    db: Session = Depends(get_db),
    current_user: SysUser = Depends(PermissionGuard(required_roles=["SUPER_ADMIN"]))
):
    """
    Update tenant details (Name, Settings).
    """
    return tenant_service.update_tenant(db, tenant_id, tenant_in)
