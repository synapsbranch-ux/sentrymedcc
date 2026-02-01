from fastapi import APIRouter, Depends, HTTPException, Body
from typing import List
from uuid import UUID
from sqlmodel import Session
from app.api.deps import get_db, get_current_active_user
from app.core.middleware import PermissionGuard
from app.schemas.user import UserRead, UserCreate, UserUpdate, UserPermissionsUpdate
from app.services.user_service import user_service
from app.models.user import SysUser
from starlette.requests import Request

router = APIRouter()

@router.get("/", response_model=List[UserRead])
def list_tenant_staff(
    request: Request,
    db: Session = Depends(get_db),
    current_user: SysUser = Depends(PermissionGuard(required_permissions=["users:manage"]))
):
    """
    List all staff members belonging to the current user's tenant.
    Context is derived from PermissionGuard (request.state.tenant_id).
    """
    tenant_id = request.state.tenant_id
    if not tenant_id:
         raise HTTPException(status_code=400, detail="Tenant context missing")
         
    return user_service.get_users_by_tenant(db, tenant_id)

@router.post("/", response_model=UserRead)
def create_staff_member(
    request: Request,
    user_in: UserCreate,
    db: Session = Depends(get_db),
    current_user: SysUser = Depends(PermissionGuard(required_permissions=["users:manage"]))
):
    """
    Create a new user and link them to the current tenant.
    """
    tenant_id = request.state.tenant_id
    return user_service.create_user_for_tenant(db, tenant_id, user_in)

@router.put("/{user_id}", response_model=UserRead)
def update_staff_member(
    request: Request,
    user_id: UUID,
    user_in: UserUpdate,
    db: Session = Depends(get_db),
    current_user: SysUser = Depends(PermissionGuard(required_permissions=["users:manage"]))
):
    """
    Update a staff member (e.g. change role, deactivate).
    Confined to the current tenant.
    """
    tenant_id = request.state.tenant_id
    return user_service.update_user(db, tenant_id, user_id, user_in)

@router.put("/{user_id}/status", response_model=UserRead)
def block_unblock_user(
    request: Request,
    user_id: UUID,
    is_active: bool = Body(..., embed=True),
    db: Session = Depends(get_db),
    current_user: SysUser = Depends(PermissionGuard(required_permissions=["users:manage"]))
):
    """
    Shortcut endpoint to Block (is_active=False) or Unblock a user.
    """
    tenant_id = request.state.tenant_id
    update_data = UserUpdate(is_active=is_active)
    return user_service.update_user(db, tenant_id, user_id, update_data)

@router.put("/{user_id}/permissions", response_model=UserRead)
def update_user_permissions(
    request: Request,
    user_id: UUID,
    perms_in: UserPermissionsUpdate,
    db: Session = Depends(get_db),
    current_user: SysUser = Depends(PermissionGuard(required_permissions=["users:manage"]))
):
    """
    Set granular permission overrides for a user.
    """
    tenant_id = request.state.tenant_id
    return user_service.update_permissions(db, tenant_id, user_id, perms_in)

@router.post("/{user_id}/password-reset")
def force_password_reset(
    request: Request,
    user_id: UUID,
    db: Session = Depends(get_db),
    current_user: SysUser = Depends(PermissionGuard(required_permissions=["users:manage"]))
):
    """
    Trigger a forced password reset (Admin function).
    """
    tenant_id = request.state.tenant_id
    return user_service.force_password_reset(db, tenant_id, user_id)
