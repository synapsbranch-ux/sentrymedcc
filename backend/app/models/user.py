from sqlmodel import SQLModel, Field, Relationship
from uuid import UUID
import uuid
from datetime import datetime
from typing import Optional, Dict, Any, List
from sqlalchemy.dialects.postgresql import JSONB
from sqlalchemy import Column
from .tenant import UserInstitution, Institution

class Role(SQLModel, table=True):
    __tablename__ = "roles"
    __table_args__ = {'extend_existing': True}
    
    id: UUID = Field(default_factory=uuid.uuid4, primary_key=True)
    code: str
    name: str 
    description: Optional[str] = None
    is_system: bool = Field(default=False)
    permissions: Optional[Dict[str, Any]] = Field(default={}, sa_column=Column(JSONB))
    created_at: datetime = Field(default_factory=datetime.utcnow)
    updated_at: datetime = Field(default_factory=datetime.utcnow)
    
    users: List["SysUser"] = Relationship(back_populates="role")

class SysUser(SQLModel, table=True):
    __tablename__ = "sys_users"
    __table_args__ = {'extend_existing': True}
    
    id: UUID = Field(default_factory=uuid.uuid4, primary_key=True)
    email: str = Field(unique=True, index=True)
    password_hash: str
    role_id: UUID = Field(foreign_key="roles.id")
    is_active: bool = Field(default=True)
    first_name: str = Field(default="")
    last_name: str = Field(default="")
    last_login_at: Optional[datetime] = None
    permissions_override: Optional[Dict[str, Any]] = Field(default=None, sa_column=Column(JSONB))
    created_at: datetime = Field(default_factory=datetime.utcnow)
    updated_at: datetime = Field(default_factory=datetime.utcnow)
    
    role: Optional[Role] = Relationship(back_populates="users")
    institutions: List["Institution"] = Relationship(back_populates="users", link_model=UserInstitution)
