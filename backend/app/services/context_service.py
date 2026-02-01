from typing import Optional, Dict, Any, List
from uuid import UUID
from sqlmodel import Session, select
from app.models.tenant import Tenant, Institution, UserInstitution
from app.models.user import SysUser, Role
from fastapi import HTTPException, status

class ContextService:
    """
    Central intelligence for Tenant Isolation and RBAC.
    """
    def __init__(self, session: Session):
        self.session = session

    def resolve_tenant_by_slug(self, slug: str) -> Optional[Tenant]:
        """
        Resolves a tenant by their unique slug.
        Returns the Tenant object or None if not found/inactive.
        """
        statement = select(Tenant).where(Tenant.slug == slug)
        tenant = self.session.exec(statement).first()
        return tenant

    def verify_user_tenant_access(self, user_id: UUID, tenant_id: UUID) -> bool:
        """
        Verifies if a user has a valid link to the specified tenant.
        Validation: User must be linked to an Institution that belongs to the target Tenant.
        """
        # UserInstitution -> Institution -> Tenant matches tenant_id
        statement = (
            select(UserInstitution)
            .join(Institution)
            .where(UserInstitution.user_id == user_id)
            .where(Institution.tenant_id == tenant_id)
        )
        link = self.session.exec(statement).first()
        return link is not None

    def get_effective_permissions(self, user: SysUser) -> Dict[str, bool]:
        """
        Calculates effective permissions by merging Role permissions 
        and User-specific overrides.
        
        Base: Role.permissions (JSON)
        Overlay: SysUser.permissions_override (JSON)
        Result: Final Dict[str, bool]
        """
        # 1. Base Role Permissions
        role_perms: Dict[str, bool] = {}
        if user.role and user.role.permissions:
            role_perms = user.role.permissions.copy()
            
        # 2. User Override Permissions
        user_perms: Dict[str, bool] = {}
        if user.permissions_override:
            user_perms = user.permissions_override.copy()
        
        # 3. Merge (User overrides Role)
        # Using dictionary unpacking for merge, user_perms keys overwrite role_perms keys
        effective = {**role_perms, **user_perms}
        
        return effective

    def get_user_institutions_for_tenant(self, user_id: UUID, tenant_id: UUID) -> List[Institution]:
        """
        Returns all institutions a user has access to within a specific tenant.
        """
        statement = (
            select(Institution)
            .join(UserInstitution)
            .where(UserInstitution.user_id == user_id)
            .where(Institution.tenant_id == tenant_id)
        )
        return self.session.exec(statement).all()
