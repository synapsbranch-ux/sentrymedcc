# SentryMed.cc Project Documentation

This artifact contains a consolidation of all documentation found in the `docs` directory.

## 1. Implementation Plan

# Implementation Plan - SentryMed.cc

## Goal Description
Build the **SentryMed.cc** Hospital SaaS Platform.
**Core Principles**: GDPR/HIPAA/SOC Compliance, Premium Aesthetics (Magic UI), and Autonomous AI Agents.
**Status**: `PLANNING PHASE` - Coding strictly paused until Specs are approved.

## User Review Required
> [!IMPORTANT]
> **Existing Database Strategy**: I will use the provided `DB_URL` (`postgres://.../railway`).
> **Action**: I need to *introspect* this database to understand the existing tables (`tenants`, `users`, etc.) so I do not break them.
>
> **AWS Cognito**: I will assume we are connecting to an *existing* User Pool. I will need the `USER_POOL_ID` and `CLIENT_ID` in the `.env` eventually.

## Architecture

### 1. Frontend: High-Performance SPA
- **Framework**: React.js (Vite)
- **UI Library**: **Shadcn/UI** + **Magic UI** (for premium animations/glassmorphism).
- **State**: TanStack Query (API integration) + Zustand (Global state).
- **Routing**: React Router.

### 2. Backend: Secure API Layer
- **Framework**: **FastAPI** (Python).
- **Auth Middleware**: Verifies AWS Cognito JWTs.
- **Database ORM**: **SQLModel** (or SQLAlchemy) to interface with the existing PostgreSQL.
- **Agents**: Python functions designed as "Tools" for Google ADK.

### 3. Database: Existing PostgreSQL
**Status**: Introspected. Found ~62 tables.
**Critical Mappings**:
- **Users** -> `sys_users` (UUID, email, password_hash, role_id).
- **Tenants** -> `tenants` & `institutions` (Multi-tenant structure).
- **Patients** -> `patients` (MRN, DOB, Gender).
- **Clinical** -> `medical_history`, `allergies` (Validated).
- **Billing** -> `invoices`, `payments` (Validated).
- **Support** -> `support_tickets`, `ticket_messages` (New).
- **AI** -> `ai_chat_sessions`, `ai_chat_messages` (New).
- **Reference** -> `ref_drugs`, `ref_icd10`, `ref_lab_tests` (New).
- **Lab (Detailed)** -> `lab_orders`, `lab_order_tests`, `lab_samples`, `lab_results` (New).


*Note: We will use `SQLModel` with `table=True` and `extend_existing=True` to map these without migrations.*

## Detailed Backend Architecture (FastAPI)
```
/backend
  /app
    /api
      /v1
        /auth       # Login (Cognito), Me
        /tenants    # SaaS Admin endpoints
        /users      # Tenant Admin endpoints (Maps to sys_users)
        /patients   # Module 4
        /clinical   # Modules 5, 6, 7 (Encounters, Rx)
    /core
      config.py     # Env vars
      security.py   # Cognito JWT Verification
      middleware.py # RBAC PermissionGuard (Role Checks)
    /models         # SQLModel classes (sys_users, roles)
    /services       # Business Logic (e.g. AdmitPatientService)
    /adk_tools      # AI Agent "Tools"
      patient_tools.py # @tool: get_patient_history(id)
```

### 4. AI Agent Architecture (Google ADK Style)
**Concept**: The AI acts as an "Intelligent Interface" to the backend. It does NOT write SQL directly.
**Tool Layer**: We expose Python functions as ADK Tools.
**Context Injection**: Every tool call must receive the `current_user` context to enforce RBAC.

#### Proposed Tools
1.  **`search_patient(query: str)`**
    - *Role*: DOCTOR, NURSE, RECEPTIONIST
    - *Action*: Fuzzy search on `patients` table.
2.  **`get_clinical_summary(patient_id: UUID)`**
    - *Role*: DOCTOR, NURSE
    - *Action*: Aggregates History, Allergies, and recent Vitals.
3.  **`create_appointment(patient_id: UUID, date: datetime, type: str)`**
    - *Role*: RECEPTIONIST
    - *Action*: Calls `AppointmentService.create()`.
4.  **`check_drug_interaction(drug_name: str, patient_id: UUID)`**
    - *Role*: DOCTOR
    - *Action*: Checks patient allergies vs drug class.

**Safety Protocol**:
- The Agent cannot bypass `PermissionGuard`.
- If a Nurse asks to "Prescribe X", the tool `prescribe_medication` will throw `403 Forbidden` because the underlying service checks the Role.

## Detailed Frontend Roadmap (React + Vite)
- **Framework**: React 18+ (Vite).
- **UI System**:
    - **Shadcn/UI**: Forms, Dialogs, Tables.
    - **Magic UI**: Animated Lists, Bento Grids (Dashboard).
    - **State**: `TanStack Query` for all API calls.
    - **Navigation**: `react-router-dom` with strict Role Guards.
    - `<ProtectedRoute roles={['SAAS_ADMIN']}>`
    - `<ProtectedRoute roles={['DOCTOR', 'NURSE']}>`
- **Tenant Management**:
    - `POST /tenants`: Create new hospital instance.
    - `PUT /tenants/{id}`: Update/Block/Renew Subscription.
    - `POST /tenants/{id}/reset-admin`: Force password reset.
- **Global Dashboard**:
    - Stats: Total Institutions, Total Revenue.

### Module 1: Core Authentication (Cognito) & Users
- **Auth**: fully compliant flows (Login, MFA, Password Reset).
- **Tenant Admin**:
    - Manage hospital staff (CRUD).
    - **Feature Toggling**: Grant/Revoke access to specific modules (e.g., enable "Pharmacy" for a Nurse).

### Modules 4-11: Clinical & Operations
(As per your detailed Tables)
- **Patients**: History, Allergies, Docs.
- **Appointments**: Calendar, Check-in.
- **Encounters**: Vitals, Notes, ICD-10.
- **Prescriptions**: PDF signing.
- **Billing**: Invoices, Insurance Claims (Addon).
- **Inventory/Pharmacy**: Stock, POS.
- **Lab**: Orders, Results.

### AI Agent Integration ("Google ADK")
The AI will be an *autonomous medical agent*.
- **Architecture**: The AI does not modify the DB directly. It calls the **same FastAPI endpoints** as the users, but through a "Tools Layer".
- **Safety**: The Agent operates *on behalf of* a user. If a Nurse asks "Book appoint", the Agent acts with `Role: NURSE` permissions.

## Next Steps (Planning Phase)
1.  **Database Introspection**: I will write a script to *read* the current table structure and generate a schema report.
2.  **API Spec**: I will verify the endpoint signatures for the critical modules.
3.  **Frontend Roadmap**: Define the route structure for the React App.


---

## 2. Backend Base Specification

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


---

## 3. Backend Development Guide

# Backend Development Guide & Roadmap

This guide defines the **Order of Operations** and the **Testing Strategy** to ensure a robust, error-free FastAPI backend for SentryMed.

---

## Part 1: Order of Development

We will build the system in **Dependencies Order** (Base -> Auth -> Core Data -> Features).

### Phase 1: The Foundation (Week 1)
1.  **Database Connection**:
    *   Configure `SQLModel` to connect to existing Railway DB (`database_schema_reference.md`).
    *   **Goal**: App starts and can read `select count(*) from tenants`.
2.  **Authentication (Module 1)**:
    *   Integrate AWS Cognito verification middleware.
    *   Implement `get_current_user` dependency.
    *   **Goal**: `GET /auth/me` returns 200 with user profile. (Prevents **401 Unauthorized**).
3.  **Permissions Engine**:
    *   Implement `PermissionGuard("role:action")`.
    *   **Goal**: A standard user hitting `/tenants/create` gets a clean **403 Forbidden**.

### Phase 2: Core Administration (Week 1-2)
4.  **SaaS Admin (Module 3)**:
    *   APIs: `GET /tenants`, `PUT /tenants/{id}`.
    *   Constraint: Must create `institutions` when creating `tenants`.
5.  **User Management (Module 2)**:
    *   APIs: `POST /users` (Tenant Admin functionality).
    *   **Critical**: Must correctly link `sys_users` to `tenants`.

### Phase 3: Clinical Core (Week 2-3)
6.  **Patient Management (Module 4)**:
    *   APIs: CRUD Patients, Medical History.
    *   **Test**: Verify Data Privacy (Tenant A cannot see Tenant B's patients).
7.  **Appointments (Module 5)**:
    *   APIs: Scheduler logic.
    *   **Logic**: Check staff availability constraints.

### Phase 4: Clinical Workflows (Week 3-4)
8.  **Encounters & Vitals (Module 6)**:
    *   The "Heart" of the medical record. Depends on Patients + Appts.
9.  **Prescriptions & Inventory (Module 7, 8, 11)**:
    *   Complex Logic: Decrement `inventory_stock` when `pharmacy/dispense` is called.

### Phase 5: Financials & AI (Week 4+)
10. **Billing (Module 9)**:
    *   APIs: Invoice generation from Encounters.
11. **AI Agent Tools**:
    *   Wrap Phase 3/4 services into "Tools".

---

## Part 2: Testing Strategy & Error Prevention

How to avoid "Stupid Errors" (500, 401, 403, 422).

### 1. The "422 Unprocessable Entity" Killer (Validation)
**Cause**: Sending data that doesn't match the Pydantic schema (e.g., sending a string for `amount_cents`).
**Solution**:
*   **Strict Pydantic Models**: Every Request Body (`SchemaCreate`) must be unit tested.
*   **Test**: `test_create_patient_invalid_email()` -> Must return 422, NOT 500.

### 2. The "401/403 Permission" Blocker (Auth Checks)
**Cause**: Forgot to attach the JWT or Role is wrong.
**Solution**:
*   **Mock Auth Dependency**: In tests, NEVER call real Cognito. Override `get_current_user`.
*   **Role Matrix Test**: Run a loop:
    ```python
    for role in [NURSE, BILLING]:
        response = client.post("/prescriptions", headers=role_headers)
        assert response.status_code == 403  # Only DOCTOR can prescribe
    ```

### 3. The "500 Internal Server Error" (The Crash)
**Cause**: Unhandled exceptions (e.g., DB connection failed, `NoneType` attribute access).
**Solution**:
*   **Service Layer Pattern**: wrap DB calls in `try/except` blocks in `services/`.
*   **Constraint Checking**: Before `POST /encounters`, check if `patient_id` exists. If not, raise `404`, don't let the DB crash with a ForeignKey error.
    *   *Bad*: DB Crash -> 500.
    *   *Good*: `if not patient: raise HTTPException(404)` -> 404.

### 4. Integration Testing Checklist
Before calling a feature "Done", you must run:
1.  **Happy Path**: Can I create it? (200/201)
2.  **Sad Path**: What if I send empty fields? (422)
3.  **Security Path**: Can a different Tenant see this? (403/404)

### Development Command
We will use `pytest` with `httpx` for fast async testing.
```bash
pytest tests/api/v1/test_auth.py -v
```

---

## Part 3: Project Filesystem Structure

We will adhere to a strict modular FastAPI structure to maintain separation of concerns.

```text
/backend
├── app/
│   ├── __init__.py
│   ├── main.py              # Application Entry Point
│   ├── api/                 # Route Controllers
│   │   ├── v1/
│   │   │   ├── api.py       # Router Aggregator
│   │   │   ├── auth.py      # Module 1
│   │   │   ├── tenants.py   # Module 3
│   │   │   ├── patients.py  # Module 4
│   │   │   └── ...
│   ├── core/                # Global Config & Security
│   │   ├── config.py        # Settings (Env Vars)
│   │   ├── security.py      # Cognito Integration
│   │   ├── middleware.py    # RBAC & Error Handling
│   ├── models/              # SQLModel Database Models
│   │   ├── user.py          # Mapped to sys_users
│   │   ├── patient.py       # Mapped to patients
│   │   └── ...
│   ├── services/            # Business Logic Layer (Crucial for testing)
│   │   ├── patient_srv.py   # "Create Patient" logic here
│   │   └── auth_srv.py
│   └── agent/               # Google ADK Agent
│       ├── __init__.py
│       ├── agent.py         # Main Agent Definition (root_agent)
│       └── tools/           # Custom Tool Definitions
│           ├── patient_tools.py 
│           └── scheduler_tools.py
├── tests/                   # Pytest Suite
│   ├── api/
│   └── services/
├── requirements.txt
└── alembic.ini              # (If migration is needed later)
```


---

## 4. Database Schema Reference

# Database Schema Reference - SentryMed.cc

> [!IMPORTANT]
> **Constraint**: We must ONLY use the tables listed below.
> Do NOT create new tables (e.g., `Users` or `Hospitals`) if a mapped table (e.g., `sys_users` or `institutions`) already exists.

## Module 1 & 2: Core, Auth & Users
| Entity | Existing Table | Key Columns | Notes |
| :--- | :--- | :--- | :--- |
| **Tenant** | `tenants` | `id`, `name`, `status`, `subscription_id` | The top-level billing entity. |
| **Hospital** | `institutions` | `id`, `tenant_id`, `name` | Physical locations under a tenant. |
| **User** | `sys_users` | `id`, `email`, `password_hash`, `role_id` | **NOT** `users`. Central user table. |
| **Role** | `roles` | `id`, `name`, `permissions` | RBAC definitions. |
| **User-Inst** | `user_institutions`| `user_id`, `institution_id` | Mapping users to specific hospitals. |

## Module 4: Patients
| Entity | Existing Table | Key Columns | Notes |
| :--- | :--- | :--- | :--- |
| **Patient** | `patients` | `id`, `mrn`, `first_name`, `dob` | Core patient profile. |
| **History** | `medical_history`| `id`, `patient_id`, `type`, `description`| Medical events/conditions. |
| **Allergy** | `allergies` | `id`, `patient_id`, `allergen` | Known allergies. |
| **Docs** | `patient_documents`| `id`, `patient_id`, `file_url` | Uploaded PDFs/Images. |

## Module 5 & 6: Clinical (Appointments & Encounters)
| Entity | Existing Table | Key Columns | Notes |
| :--- | :--- | :--- | :--- |
| **Appt** | `appointments` | `id`, `patient_id`, `staff_id`, `start_time` | Calendar events. |
| **Encounter**| `encounters` | `id`, `appt_id`, `patient_id`, `notes` | The actual visit/consultation record. |
| **Vitals** | `vital_signs` | `id`, `encounter_id`, `bp`, `hr`, `temp` | Clinical measurements. |
| **Diagnosis**| `diagnoses` | `id`, `encounter_id`, `icd10_code` | Diagnostic results. |

## Module 7, 8, 11: Rx, Inventory, Pharmacy
| Entity | Existing Table | Key Columns | Notes |
| :--- | :--- | :--- | :--- |
| **Rx** | `prescriptions` | `id`, `encounter_id`, `status` | Medical orders. |
| **Rx Item** | `prescription_items`| `id`, `rx_id`, `drug_name`, `dosage` | Line items. |
| **Product** | `products` | `id`, `name`, `sku`, `type` | Inventory master list. |
| **Stock** | `inventory_stock` | `id`, `product_id`, `location_id`, `qty`| Current counts. |
| **Movement** | `stock_movements` | `id`, `product_id`, `delta`, `reason` | Audit trail. |

## Module 9: Billing
| Entity | Existing Table | Key Columns | Notes |
| :--- | :--- | :--- | :--- |
| **Invoice** | `invoices` | `id`, `patient_id`, `amount_cents` | Bill to patient/insurance. |
| **Payment** | `payments` | `id`, `invoice_id`, `amount`, `method` | Receipts. |
| **Service** | `billing_services` | `id`, `code`, `price_cents` | Chargemaster/Price list. |
| **Claim** | `insurance_claims` | `id`, `invoice_id`, `payer_id` | (Addon) External claims. |

## Module 10: Laboratory (Detailed)
| Entity | Existing Table | Key Columns | Notes |
| :--- | :--- | :--- | :--- |
| **Lab Order** | `lab_orders` | `id`, `patient_id` | Top level order. |
| **Order Test**| `lab_order_tests` | `id`, `order_id`, `test_id` | Specific test requested. |
| **Sample** | `lab_samples` | `id`, `order_id`, `barcode`, `sample_type` | Physical specimen. |
| **Results** | `lab_results` | `id`, `order_test_id`, `validated_at` | Result container. |
| **Res Value** | `lab_result_values` | `id`, `result_id`, `parameter_id`, `value` | Granular data points. |

## AI & Documents
| Entity | Existing Table | Key Columns | Notes |
| :--- | :--- | :--- | :--- |
| **Chat Session**| `ai_chat_sessions` | `id`, `user_id`, `title` | Conversation history container. |
| **Message** | `ai_chat_messages` | `id`, `session_id`, `role`, `content` | Individual prompts/responses. |
| **Documents** | `documents` | `id`, `entity_type`, `entity_id`, `url` | Generic file storage (maybe used alongside `patient_documents`). |

## Reference Tables (Read-Only Lookups)
| Entity | Existing Table | Key Columns | Notes |
| :--- | :--- | :--- | :--- |
| **Drugs** | `ref_drugs` | `id`, `name`, `generic_name` | Drug database. |
| **ICD10** | `ref_icd10` | `code`, `description` | Diagnostic codes. |
| **Lab Test** | `ref_lab_tests` | `id`, `name`, `code` | Test catalog. |
| **Lab Param** | `ref_lab_parameters`| `id`, `test_id`, `name`, `unit` | Result fields typical for a test. |


---

## 5. Auth Security Verification Scenarios

# Auth Security Verification Scenarios

## Test 1: Forged Token Signature
**Goal**: Verify that a token with a modified signature is rejected.

**Scenario**:
1. Login to get a valid JWT.
2. Decode the JWT header and payload.
3. Modify the payload (e.g., change `role` to `admin`).
4. Re-sign the token with a *different* private key (or leave signature invalid).
5. Send to `GET /auth/me`.

**Expected Result**:
- Application parses header `kid`.
- Finds valid public key in JWKS cache.
- Tries to verify signature against the valid public key.
- Verification fails.
- Returns `401 Unauthorized` with detail "Signature verification failed" or "Authentication error".

## Test 2: Invalid Issuer/Audience
**Goal**: Verify strict checks for `iss` and `aud`.

**Scenario**:
1. Create a valid generic OIDC token from a different provider (e.g., Auth0 or another Cognito pool).
2. Send to `GET /auth/me`.

**Expected Result**:
- `security.py` checks `iss` claim.
- Mismatch vs `https://cognito-idp.{region}.amazonaws.com/{user_pool_id}`.
- Returns `401 Unauthorized` ("Invalid token issuer" or similar).

## Test 3: Force Change Password Flow
**Goal**: Verify the challenge response flow.

**Scenario**:
1. Admin creates a user with temporary password.
2. User calls `POST /auth/login` with temp password.
3. **Response**: `403 Forbidden` with header `X-Challenge: NEW_PASSWORD_REQUIRED` and `X-Session: <session_id>`.
4. User calls `POST /auth/force-change-password` with `{session: <session_id>, username: <email>, new_password: <new_pass>}`.
5. **Response**: `200 OK` with valid `access_token`.

## Test 4: Profile Update Validation
**Goal**: Ensure `UserUpdate` model usage.

**Scenario**:
1. Call `PUT /auth/me` with invalid body keys (e.g., `{"admin": true}`).
2. **Response**: `422 Unprocessable Entity` (FastAPI Pydantic validation) ignoring extra fields or rejecting them if strict. The critical part is that logic only extracts `first_name` and `last_name` from the validated model.


---

## 6. Task List

# SentryMed.cc Implementation Tasks

- [ ] Project Initialization <!-- id: 0 -->
- [ ] Phase 1: Specifications & Architecture (Current) <!-- id: 0 -->
    - [x] Define Backend Architecture (FastAPI + Middleware) <!-- id: 1 -->
    - [x] Design Frontend Roadmap (React Vite + Shadcn/Magic UI) <!-- id: 2 -->
    - [x] Create Database Schema Reference (`database_schema_reference.md`) <!-- id: 100 -->
    - [x] Create Backend Development Guide (`backend_development_guide.md`) <!-- id: 101 -->
    - [x] Plan Backend Base (Env, Config, Models) (`backend_base_spec.md`) <!-- id: 102 -->
    - [x] Analyze Existing Database Schema (Deep Dive) <!-- id: 3 -->
    - [x] Define AI Agent Tool Interfaces ("Google ADK" style) <!-- id: 4 -->

- [ ] Phase 2: Core Implementation <!-- id: 41 -->
    - [ ] Frontend Setup: React Vite + Tailwind + Shadcn/UI <!-- id: 42 -->
    - [x] Provision Infrastructure (S3, Cognito, Secrets) <!-- id: 900 -->
    - [x] Backend Setup: FastAPI + SQLModel/SQLAlchemy <!-- id: 43 -->
    - [x] Auth Integration: AWS Cognito (Server & Client) <!-- id: 44 -->
    - [x] Roles & Permissions Implementation (SaaS Admin vs Tenant Admin) <!-- id: 45 -->

- [ ] Phase 3: Module Implementation (1-11) <!-- id: 46 -->
    - [x] Module 1: Auth (Login, Reset, Profile, Optimizations) <!-- id: 47 -->
        - [x] Challenge Handling (Force Change Password)
        - [x] Enhanced Security (Issuer Check)
        - [x] Robust Exception Handling & Logging (Fixed 500 Error catch)
    - [ ] Module 2: User Management (Create Users, Assign Roles) <!-- id: 48 -->
    - [ ] Module 3: Tenants (SaaS Admin Stats & Control) <!-- id: 49 -->
    - [ ] Module 4: Patients (History, Allergies, Docs) <!-- id: 50 -->
    - [ ] Module 5: Appointments (Scheduler, Check-in) <!-- id: 51 -->
    - [ ] Module 6: Encounters (Vitals, Notes, Diagnoses) <!-- id: 52 -->
    - [ ] Module 7: Prescriptions (PDF, Drug Ref) <!-- id: 53 -->
    - [ ] Module 8 & 11: Inventory & Pharmacy (Stock, POS) <!-- id: 54 -->
    - [ ] Module 9: Billing (Invoices, Payments, Claims) <!-- id: 55 -->
    - [ ] Module 10: Lab (Orders, Results) <!-- id: 56 -->
    - [ ] AI Agent: Tool-calling implementation <!-- id: 57 -->

