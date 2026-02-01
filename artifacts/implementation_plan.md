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
      security.py   # Cognito JWT Verification
      middleware.py # RBAC PermissionGuard (Role Checks)
    /models         # SQLModel classes (sys_users, roles)
    /services       # Business Logic (e.g. AdmitPatientService)
    /adk_tools      # AI Agent "Tools"
      patient_tools.py # @tool: get_patient_history(id)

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
