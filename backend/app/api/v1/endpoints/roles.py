from typing import List, Any
from fastapi import APIRouter, Depends, HTTPException
from sqlmodel import Session, select

from app.api.deps import get_db, get_current_active_user
from app.models.user import Role, SysUser
from app.schemas.user import RoleRead

router = APIRouter()

@router.get("/", response_model=List[RoleRead])
def list_roles(
    db: Session = Depends(get_db),
    current_user: SysUser = Depends(get_current_active_user),
    skip: int = 0,
    limit: int = 100
):
    """
    Retrieve all available roles.
    Public for any authenticated user to see roles for filtering/assignment (if permitted).
    """
    roles = db.exec(select(Role).offset(skip).limit(limit)).all()
    return roles
