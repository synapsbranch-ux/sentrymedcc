from sqlmodel import SQLModel, Field, Relationship
from sqlalchemy import Column, JSON
from uuid import UUID, uuid4
from typing import Optional, List, Dict, Any
from sqlalchemy import Column, JSON
from datetime import datetime

class Tenant(SQLModel, table=True):
    __tablename__ = "tenants"
    
    id: UUID = Field(default_factory=uuid4, primary_key=True)
    name: str
    status: str  # 'active', 'suspended'
    subscription_id: Optional[str] = None
    slug: str = Field(index=True, unique=True) # Added slug as it's critical for lookup
    settings: Optional[Dict[str, Any]] = Field(default={}, sa_column=Column(JSON))
    subscription_start_date: Optional[datetime] = None
    subscription_end_date: Optional[datetime] = None

class UserInstitution(SQLModel, table=True):
    __tablename__ = "user_institutions"
    
    user_id: UUID = Field(foreign_key="sys_users.id", primary_key=True)
    institution_id: UUID = Field(foreign_key="institutions.id", primary_key=True)
    is_primary: bool = Field(default=False)
    created_at: datetime = Field(default_factory=datetime.utcnow)

class Institution(SQLModel, table=True):
    __tablename__ = "institutions"

    id: UUID = Field(default_factory=uuid4, primary_key=True)
    tenant_id: UUID = Field(foreign_key="tenants.id")
    name: str
    
    # Relationship to Users via UserInstitution
    users: List["SysUser"] = Relationship(back_populates="institutions", link_model=UserInstitution)
