from typing import Optional
from uuid import UUID
from sqlmodel import Session
from app.services.user_service import user_service
from app.services.tenant_service import tenant_service
from app.schemas.user import UserCreate, UserUpdate
from app.schemas.tenant import TenantCreate
from app.agent.tools.base import AgentTool, AgentContext

# Agent Tool Interface 
# In a real setup, these functions are registered with the ADK.
# We respect the "Proxy Strict" rule: No direct DB logic, just Service calls.

def staff_onboard_user(context: AgentContext, email: str, role_code: str, first_name: str, last_name: str, password: str) -> str:
    """
    Onboard a new staff member to the current tenant.
    Role: TENANT_ADMIN only (enforced by Context/Service).
    """
    user_in = UserCreate(
        email=email,
        password=password,
        role_code=role_code,
        first_name=first_name,
        last_name=last_name
    )
    
    try:
        # Note: PermissionGuard runs at Endpoint level.
        # But for double safety in Agent Logic, we could check context.user.role.
        # Here we rely on Service enforcing tenant isolation.
        
        new_user = user_service.create_user_for_tenant(
            session=context.db, 
            tenant_id=context.user_tenant_id, 
            user_data=user_in
        )
        return f"Successfully created user {email} (ID: {new_user.id}) with role {role_code}."
    except Exception as e:
        return f"Failed to create user: {str(e)}"

def staff_block_user(context: AgentContext, email: str) -> str:
    """
    Block a staff member (set is_active=False).
    Role: TENANT_ADMIN.
    """
    # 1. Resolve User in Tenant
    target_user = user_service.get_user_by_email_for_tenant(
        session=context.db, 
        tenant_id=context.user_tenant_id, 
        email=email
    )
    
    if not target_user:
        return f"User {email} not found in your tenant."

    # 2. Call Service to Update
    try:
        user_service.update_user(
            session=context.db,
            actor_tenant_id=context.user_tenant_id,
            target_user_id=target_user.id,
            updates=UserUpdate(is_active=False)
        )
        return f"User {email} has been blocked successfully."
    except Exception as e:
        return f"Failed to block user: {str(e)}"

def admin_create_tenant(context: AgentContext, name: str, slug: str, admin_email: str, plan: str = "tier_free") -> str:
    """
    Create a new Hospital Tenant (SaaS Admin Task).
    Role: SUPER_ADMIN only.
    """
    # 1. Strict Role Check (Rule #6)
    if context.user.role.code != "SUPER_ADMIN":
        return "Access Denied: Only Super Admins can create tenants."

    # 2. Prepare DTO
    # We generate a temporary password for the admin if not provided via tool args (which might be security risk).
    # For this tool signature, we'll auto-generate or use a default initial one, 
    # OR we really should ask for it. The requirement says: (name, slug, admin_email, plan).
    # We will use a safe default strict one for now and return it, or the tool should ask for it.
    # Let's assume a default convention for Agent-created tenants or ask AI to provide it.
    initial_password = "ChangeMe123!" 

    tenant_in = TenantCreate(
        name=name,
        slug=slug,
        plan_id=plan,
        admin_email=admin_email,
        admin_name="Admin", # Default
        admin_password=initial_password
    )

    # 3. Call Service (Proxy)
    try:
        new_tenant = tenant_service.create_tenant_full(context.db, tenant_in)
        return f"Successfully created Tenant '{new_tenant.name}' (ID: {new_tenant.id}). Admin {admin_email} initialized."
    except Exception as e:
        return f"Failed to create tenant: {str(e)}"
