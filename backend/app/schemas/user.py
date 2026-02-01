from pydantic import BaseModel, Field, EmailStr
from typing import Optional, Dict, Any, List
from uuid import UUID
from datetime import datetime

class UserBase(BaseModel):
    email: EmailStr
    is_active: bool = True

class RoleRead(BaseModel):
    id: UUID
    name: str
    code: str
    description: Optional[str] = None
    permissions: Optional[Dict[str, Any]] = None  # Can be null in DB
    is_system: bool

    @property
    def permissions_dict(self) -> Dict[str, Any]:
        """Return permissions as dict, defaulting empty if null"""
        return self.permissions or {}

    class Config:
        from_attributes = True

class UserCreate(UserBase):
    password: str = Field(..., min_length=8)
    role_code: str # e.g. "DOCTOR", "NURSE"
    first_name: str
    last_name: str # Potentially stored in a separate Profile table, but we might pass it here for logic

class UserUpdate(BaseModel):
    # email: Optional[EmailStr] = None # Generally hard to update email without verification
    is_active: Optional[bool] = None
    role_id: Optional[UUID] = None
    first_name: Optional[str] = None
    last_name: Optional[str] = None

class UserPermissionsUpdate(BaseModel):
    permissions_override: Dict[str, Any]

class UserRead(UserBase):
    id: UUID
    role_id: UUID
    first_name: str
    last_name: str
    last_login_at: Optional[datetime] = None
    permissions_override: Optional[Dict[str, Any]] = None
    role: Optional[RoleRead] = None
    
    # We might want to enrich this with Role name in the service layer or via relationship response
    
    class Config:
        from_attributes = True
