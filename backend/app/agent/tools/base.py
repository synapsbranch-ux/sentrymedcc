from dataclasses import dataclass, field
from typing import Optional
from uuid import UUID
from sqlmodel import Session
from app.models.user import SysUser


@dataclass
class AgentContext:
    """
    Injected into every agent tool call.
    Carries authenticated user, tenant scope, and DB session.
    No tool may bypass these constraints.
    """
    user: SysUser
    db: Session
    user_tenant_id: UUID
    request_id: Optional[str] = None


class AgentTool:
    """
    Marker base class for all agent tools.
    Not mandatory, but serves as documentation/type anchor.
    """
    pass
