# Backend Base Specification

This document defines the **Core Foundation** of the backend.
**Critical Goal**: Ensure `SQLModel` classes map 1:1 to the existing Railway PostgreSQL database without triggering invalid migrations.

---

## 1. Environment Variables (`.env`)

We need these variables to start `main.py` successfully.

```properties
# --- Database (Existing Railway DB) ---
# Use the URL provided in your original .env
DATABASE_URL=postgresql://postgres:AacdXhglNmsMIuBjMZrbdgyEanbewfCz@yamabiko.proxy.rlwy.net:11270/railway

# --- Authentication (AWS Cognito) ---
# You need to provide these from your AWS Console
COGNITO_USER_POOL_ID=us-east-1_xxxxxxxxx
COGNITO_CLIENT_ID=xxxxxxxxxxxxxxxxxxxxxxxxxx
COGNITO_REGION=us-east-1

# --- Security ---
# Generated via `openssl rand -hex 32`
SECRET_KEY=generated_secret_key_here
ALGORITHM=HS256
ACCESS_TOKEN_EXPIRE_MINUTES=30

# --- AI Agent (Google ADK) ---
GOOGLE_API_KEY=AIzaSy...
GEMINI_MODEL=gemini-1.5-pro-latest

# --- CORS ---
BACKEND_CORS_ORIGINS=["http://localhost:5173", "https://sentrymed.cc"]
```

---

## 2. Core Configuration (`app/core/config.py`)

Using `pydantic-settings` to strictly validate the `.env` on startup.

```python
from pydantic_settings import BaseSettings

class Settings(BaseSettings):
    # API info
    API_V1_STR: str = "/api/v1"
    PROJECT_NAME: str = "SentryMed.cc API"
    
    # DB
    DATABASE_URL: str
    
    # Auth
    COGNITO_USER_POOL_ID: str
    COGNITO_CLIENT_ID: str
    COGNITO_REGION: str = "us-east-1"
    
    # AI
    GOOGLE_API_KEY: str
    GEMINI_MODEL: str = "gemini-1.5-pro-latest"

    class Config:
        env_file = ".env"

settings = Settings()
```

---

## 3. SQLModel Definitions ("The Truth")

These models map **Read-First** to the *Existing Tables*.
Note `table=True` and `__tablename__` match strict DB introspection.

### Core Modules (Auth & Tenants)

```python
# app/models/tenant.py
from sqlmodel import SQLModel, Field
from uuid import UUID
from typing import Optional

class Tenant(SQLModel, table=True):
    __tablename__ = "tenants"
    
    id: UUID = Field(default=None, primary_key=True)
    name: str
    status: str  # 'active', 'suspended'
    subscription_id: Optional[str] = None
    # No relationship definitions needed for basic mapping yet

class Institution(SQLModel, table=True):
    __tablename__ = "institutions"

    id: UUID = Field(default=None, primary_key=True)
    tenant_id: UUID = Field(foreign_key="tenants.id")
    name: str
```

```python
# app/models/user.py
from sqlmodel import SQLModel, Field
from uuid import UUID
from datetime import datetime
from typing import Optional

class SysUser(SQLModel, table=True):
    __tablename__ = "sys_users"  # CRITICAL: Maps to 'sys_users', NOT 'users'
    
    id: UUID = Field(default=None, primary_key=True)
    email: str = Field(unique=True, index=True)
    password_hash: str
    role_id: UUID = Field(foreign_key="roles.id")
    is_active: bool = Field(default=True)
    last_login_at: Optional[datetime] = None

class Role(SQLModel, table=True):
    __tablename__ = "roles"
    
    id: UUID = Field(default=None, primary_key=True)
    name: str # 'SUPER_ADMIN', 'DOCTOR', etc.
    permissions: dict = Field(default={}, sa_type="JSONB")
```

### Clinical Modules

```python
# app/models/patient.py
from sqlmodel import SQLModel, Field
from uuid import UUID
from datetime import date
from typing import Optional

class Patient(SQLModel, table=True):
    __tablename__ = "patients"
    
    id: UUID = Field(default=None, primary_key=True)
    tenant_id: UUID = Field(foreign_key="tenants.id")
    first_name: str
    last_name: str
    date_of_birth: Optional[date] = None
    mrn: Optional[str] = None  # Medical Record Number
    email: Optional[str] = None
```

```python
# app/models/clinical.py
from sqlmodel import SQLModel, Field
from uuid import UUID
from datetime import datetime

class Appointment(SQLModel, table=True):
    __tablename__ = "appointments"
    
    id: UUID = Field(default=None, primary_key=True)
    patient_id: UUID = Field(foreign_key="patients.id")
    staff_id: UUID = Field(foreign_key="sys_users.id")
    start_time: datetime
    status: str # 'scheduled', 'cancelled'

class Encounter(SQLModel, table=True):
    __tablename__ = "encounters"
    
    id: UUID = Field(default=None, primary_key=True)
    patient_id: UUID = Field(foreign_key="patients.id")
    doctor_id: UUID = Field(foreign_key="sys_users.id")
    notes: str
    created_at: datetime = Field(default_factory=datetime.utcnow)
```
