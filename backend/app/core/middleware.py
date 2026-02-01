from fastapi import Depends, HTTPException, status, Request, Header
from app.api.deps import get_current_active_user, get_db
from app.models.user import SysUser
from app.services.context_service import ContextService
from sqlmodel import Session
from typing import Optional, List

class PermissionGuard:
    """
    Dependency for enforcing:
    1. Authentication (via get_current_active_user)
    2. Tenant Isolation (via X-Tenant-Slug)
    3. Authorization (via Granular Permissions or Roles)
    """
    def __init__(self, required_permissions: Optional[List[str]] = None, required_roles: Optional[List[str]] = None):
        self.required_permissions = required_permissions or []
        self.required_roles = required_roles or []

    def __call__(
        self, 
        request: Request,
        x_tenant_slug: Optional[str] = Header(None, alias="X-Tenant-Slug"),
        user: SysUser = Depends(get_current_active_user),
        session: Session = Depends(get_db)
    ) -> SysUser:
        """
        Validates access and returns the user context.
        Raises 403 if access is denied.
        """
        is_super_admin = user.role and user.role.code == "SUPER_ADMIN"
        ctx_service = ContextService(session)

        # 1. Tenant Context Resolution & Isolation
        if x_tenant_slug:
            tenant = ctx_service.resolve_tenant_by_slug(x_tenant_slug)
            
            if not tenant:
                 raise HTTPException(status_code=404, detail="Tenant context not found")

            # Store resolved tenant in request state for downstream use
            request.state.tenant = tenant
            request.state.tenant_id = tenant.id
            print(f"DEBUG: Resolved Tenant Slug '{x_tenant_slug}' to ID: {tenant.id} (type: {type(tenant.id)})")
            
            # Verify User belongs to this Tenant
            if not ctx_service.verify_user_tenant_access(user.id, tenant.id):
                # Super Admin Bypass isolation check
                if not is_super_admin:
                    raise HTTPException(
                        status_code=status.HTTP_403_FORBIDDEN,
                        detail="Access to this tenant is denied"
                    )
            
        else:
            # If no tenant header: Allowed only for Super Admin
            if not is_super_admin:
                raise HTTPException(
                    status_code=status.HTTP_400_BAD_REQUEST,
                    detail="X-Tenant-Slug header is required"
                )

        # 2. Role Check (Strict)
        if self.required_roles:
            if user.role.code not in self.required_roles:
                raise HTTPException(
                    status_code=status.HTTP_403_FORBIDDEN,
                    detail=f"Role {user.role.code} not authorized for this resource"
                )

        # 3. Permission Check
        if self.required_permissions:
            # Super Admin Bypass permission check
            if is_super_admin:
                request.state.user = user
                return user
                
            effective_permissions = ctx_service.get_effective_permissions(user)
            
            for perm in self.required_permissions:
                if not effective_permissions.get(perm):
                    raise HTTPException(
                        status_code=status.HTTP_403_FORBIDDEN,
                        detail=f"Missing required permission: {perm}"
                    )
        
        request.state.user = user
        return user
