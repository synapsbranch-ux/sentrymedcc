from typing import Generator, Annotated
from sqlmodel import Session, select
from sqlalchemy.orm import joinedload
from fastapi import Depends, HTTPException, status
from app.core.db import engine
from app.core.security import get_current_user
from app.models.auth import TokenPayload
from app.models.user import SysUser

def get_db() -> Generator[Session, None, None]:
    with Session(engine) as session:
        yield session

SessionDep = Annotated[Session, Depends(get_db)]
CurrentUser = Annotated[TokenPayload, Depends(get_current_user)]

def get_current_active_user(
    current_user: CurrentUser,
    session: SessionDep
) -> SysUser:
    # Look up user by email (not by Cognito sub, which is different from DB id)
    email = current_user.email
    
    if not email:
        raise HTTPException(status_code=401, detail="Email not found in token")
    
    statement = select(SysUser).where(SysUser.email == email).options(joinedload(SysUser.role))
    user = session.exec(statement).first()
    
    if not user:
        raise HTTPException(status_code=404, detail="User not found in system")
        
    if not user.is_active:
        raise HTTPException(status_code=400, detail="Inactive user")
        
    return user
