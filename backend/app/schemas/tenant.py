from pydantic import BaseModel, Field, EmailStr
from typing import Optional, Dict, Any, List
from uuid import UUID
from enum import Enum
from datetime import datetime

class SubscriptionPlan(str, Enum):
    MONTHLY = "monthly"
    QUARTERLY = "quarterly"
    YEARLY = "yearly"
    TEN_YEAR = "ten_year"

class TenantStatus(str, Enum):
    ACTIVE = "active"
    SUSPENDED = "suspended"

class TenantBase(BaseModel):
    name: str = Field(..., min_length=2, max_length=100)
    slug: str = Field(..., min_length=2, max_length=50, pattern="^[a-z0-9-]+$")
    subscription_id: Optional[str] = "free_tier"
    settings: Optional[Dict[str, Any]] = {}

class TenantCreate(TenantBase):
    admin_email: EmailStr
    admin_name: str
    admin_password: str = Field(..., min_length=8)
    plan_id: str = "tier_free" # Defined in requirements

class TenantUpdate(BaseModel):
    name: Optional[str] = None
    slug: Optional[str] = None
    admin_email: Optional[EmailStr] = None
    status: Optional[TenantStatus] = None
    subscription_id: Optional[str] = None
    settings: Optional[Dict[str, Any]] = None
    subscription_start_date: Optional[datetime] = None
    subscription_end_date: Optional[datetime] = None

class TenantRead(TenantBase):
    id: UUID
    status: str
    admin_email: Optional[str] = None
    subscription_start_date: Optional[datetime] = None
    subscription_end_date: Optional[datetime] = None

    class Config:
        from_attributes = True
