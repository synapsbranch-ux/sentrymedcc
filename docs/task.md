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
    - [x] **Finalize Role & Permission Engine Design** (`role_permission_design_spec.md`) <!-- id: 5 -->

- [ ] Phase 2: Core Implementation <!-- id: 41 -->
    - [ ] Frontend Setup: React Vite + Tailwind + Shadcn/UI <!-- id: 42 -->
    - [x] Provision Infrastructure (S3, Cognito, Secrets) <!-- id: 900 -->
    - [x] Backend Setup: FastAPI + SQLModel/SQLAlchemy <!-- id: 43 -->
    - [x] Auth Integration: AWS Cognito (Server & Client) <!-- id: 44 -->
    
    - [x] **Role & Permission Engine Implementation (Phase 2.5)** <!-- id: 45 -->
        > **Strict Order of Operations**: Data -> Services -> Middleware -> Data Injection -> Validation.
        
        - [x] **Step 1: Data Modeling (The Foundation)**
            - [x] **Task 1**: Create `UserInstitution` Model (SQLModel) <!-- id: 60 -->/app/models/tenant.py`)
                - Define `UserInstitution` class with `user_id`, `institution_id` keys.
                - Add SQLAlchemy relationship to `SysUser` (`user.py`) -> `institutions`.
                - Add SQLAlchemy relationship to `Institution` (`tenant.py`) -> `users`.
            
        - [x] **Step 2: Core Logic (The Brain)**
            > **Objective**: Implement the central intelligence for **Tenant Isolation** and **Role-Based Access Control (RBAC)**. This layer answers "Who is this?", "Where are they?", and "What can they do?". It serves as the single source of truth for all security decisions, enforcing the rules defined in `role_permission_design_spec.md`.

            - [x] **2.1 Implement `ContextService`** (`backend/app/services/context_service.py`)
                - **Goal**: Encapsulate all tenant-resolution logic.
                - Implement `resolve_tenant_by_slug(slug: str) -> Optional[Tenant]`:
                    - Query `tenants` table by `slug`.
                    - Return `Tenant` object or `None` if not found (or inactive).
                - Implement `verify_user_tenant_access(user_id: UUID, tenant_id: UUID) -> bool`:
                    - Query `UserInstitution` joined with `Institution`.
                    - Validation: User must be linked to an Institution that belongs to the target Tenant.
                    - Return `True` if valid, `False` otherwise.
                - Implement `get_effective_permissions(user: SysUser) -> Dict[str, bool]`:
                    - Base: Load `Role.permissions` (JSON).
                    - Overlay: Merge `SysUser.permissions_override` (JSON) on top.
                    - Return final permission set.
            
            - [x] **2.2 Implement Public Branding Endpoint** (`backend/app/api/v1/endpoints/auth.py`)
                - **Goal**: Allow frontend to "White-Label" itself before login AND apply tenant theming to the Staff/Admin Dashboard.
                - Create `GET /auth/manifest/{slug}` (Public, No Auth):
                    - **Input**: Tenant Slug (e.g., `hopital-nord`).
                    - **Process**: Call `ContextService.resolve_tenant_by_slug()`.
                    - **Output**: Return `tenant.settings` (JSON) containing:
                        - `branding`: 
                            - `logo_url`: For Login screen and Dashboard Header.
                            - `primary_color`: For Buttons, Links, and Dashboard active states.
                            - `login_bg_url`: Specific to Login page.
                        - `modules`: `{ lab: bool, pharmacy: bool }`
                    - **Error Handling**: Return 404 if tenant not found.

        - [x] **Step 3: Security Layer (The Guard)**
            > **Objective**: Create a robust Dependency Injection (DI) component, `PermissionGuard`, that enforces ALL security policies. No endpoint should ever access a tenant's data without passing through this layer.

            - [x] **3.1 Upgrade `PermissionGuard`** (`backend/app/core/middleware.py`)
                - **Goal**: A callable class returning `SysUser` only if all checks pass.
                - **Logic Flow**:
                    1.  **Authentication**: Dependency on `get_current_active_user`.
                    2.  **Super Admin Bypass**: If `user.role.code == 'SUPER_ADMIN'`, return User immediately (Bypass all checks).
                    3.  **Tenant Context Resolution**:
                        - Extract header `X-Tenant-Slug`.
                        - Call `ContextService.resolve_tenant_by_slug()`.
                        - If missing/invalid -> **404 Not Found** (Do not leak tenant existence).
                    4.  **Isolation Verification**: 
                        - Call `ContextService.verify_user_tenant_access(user.id, tenant.id)`.
                        - If False -> **403 Forbidden** (Strict Isolation).
                        - *Action*: Inject `tenant_id` into `request.state` for downstream use.
                    5.  **Permission Check** (if `required_permissions` list provided):
                        - Call `ContextService.get_effective_permissions(user)`.
                        - For each required permission:
                            - Check if present AND `True` in effective permissions.
                            - If any missing -> **403 Forbidden** ("Missing required permission: {perm}").
                - **Return**: Validated `SysUser` object.

        - [x] **Step 4: Data Seed (The Configuration)**
            - [x] **4.1 Create Seeding Script** (`backend/scripts/seed_roles.py`)
                - Define Dictionary of all Roles (SA, TA, DOC...) matching Spec.
                - Define Dictionary of all Permissions matching Matrix.
                - Script must Upsert (Update if exists) into `roles` table.
            - [x] **4.2 Execute Seed** (`python backend/scripts/seed_roles.py`)

        - [x] **Step 5: Validation (The Proof)**
            > **Objective**: Verify the entire security stack using the live cloud environment with seeded test data.

            - [x] **5.1 Create Test Data Seeding Script** (`backend/scripts/seed_test_data.py`)
                - **Goal**: Create reproducible test scenarios in the live DB.
                - **Data to Generate**:
                    - 2 Tenants (`Tenant A`, `Tenant B`).
                    - 2 Institutions per Tenant.
                    - Users with Roles: `Test_Doctor`, `Test_Nurse`, `Test_SuperAdmin`.
                    - Cross-Tenant Scenarios (User linked to Tenant A but not B).

            - [x] **5.2 Test Auth Endpoints** (`backend/tests/test_auth_endpoints.py`)
                - **Goal**: specific verification of all Authentication routes.
                - Scenarios:
                    - [x] Login (Valid/Invalid) -> JWT.
                    - [x] Refresh Token flow.
                    - [x] Password Reset flow (Request/Confirm).
                    - [x] User Profile (`/me`).

            - [x] **5.3 Test Permission Engine** (`backend/tests/test_permissions_engine.py`)
                - **Goal**: Verify Multi-Tenancy and RBAC.
                - Scenarios:
                    - [x] Cross-Tenant access (User A -> Tenant B) -> 403 Forbidden.
                    - [x] Invalid Tenant Slug -> 404 Not Found.
                    - [x] RBAC: Doctor (OK) vs. Nurse (403) for `create:prescriptions`.
                  - [x] Super Admin Bypass: Verified access to unrelated tenant.

- [ ] Phase 3: Module Implementation (1-11) <!-- id: 46 -->
    - [x] Module 1: Auth (Login, Reset, Profile, Optimizations) <!-- id: 47 -->
    - [ ] Module 2: User Management (Tenant Admin) <!-- id: 48 -->
        > **Constraint**: RESTRICTED to Current Tenant. Reference: `saas_tenant_admin_impl_plan.md` Section 2.
        - [x] **Data & Schemas** (`app/schemas/user.py`)
            - [x] Create Pydantic Models: `UserCreate` (email, role, name), `UserUpdate` (role, is_active), `UserRead`.
            - [x] Validate `UserPermissionsUpdate` schema for granular overrides.
        - [x] **Service Layer** (`app/services/user_service.py`)
            - [x] Implement `create_user(tenant_id, user_data)`: Must create `SysUser` + `UserInstitution` link transactionally.
            - [x] Implement `get_users_by_tenant(tenant_id, filters)`: Must force filter by `tenant_id` on `UserInstitution`.
            - [x] Implement `update_user(actor_tenant_id, target_user_id, updates)`: Verify target user belongs to actor's tenant before update.
            - [x] Implement `reset_password(actor_tenant_id, target_user_id)`: Call Cognito AdminSetUserPassword.
        - [x] **API Layer** (`app/api/v1/endpoints/users.py`)
            - [x] **Guard**: Apply `Depends(PermissionGuard(required_permissions=['users:manage']))`.
            - [x] **Endpoint**: `POST /` (Create Staff) -> Calls `UserService.create_user`.
            - [x] **Endpoint**: `GET /` (List Staff) -> Calls `UserService.get_users_by_tenant`.
            - [x] **Endpoint**: `PUT /{id}` (Update Role/Info) -> Calls `UserService.update_user`.
            - [x] **Endpoint**: `PUT /{id}/status` (Block/Unblock) -> Calls `UserService.update_user(is_active=False)`.
            - [x] **Endpoint**: `POST /{id}/password-reset` (Force Reset) -> Calls `UserService.reset_password`.
            - [x] **Endpoint**: `PUT /{id}/permissions` (Overrides) -> Updates `SysUser.permissions_override`.
        - [x] **AI Agent Tools** (`app/agent/tools/admin_tools.py`)
            - [x] Register Tool: `staff_onboard_user` (Wraps `create_user`).
            - [x] Register Tool: `staff_block_user` (Wraps `update_user` status).
        - [x] **Validation & Testing** (`tests/test_module_2_users.py`)
            - [x] Test Isolation: Tenant A Admin cannot fetch/update Tenant B User.
            - [x] Test Auth: Non-Admin cannot access endpoints.
            - [x] Test Flow: Blocked user cannot login.

    - [x] Phase 2.5: Real Auth Integration & Refinement (Current) <!-- id: 500 -->
        - [x] **Step 1: Auth Service Upgrade** (`app/services/auth_srv.py`)
            - [x] Implement `admin_create_user` (Boto3).
            - [x] Implement `admin_set_user_password` (Boto3).
            - [x] Implement `admin_disable_user` / `admin_enable_user` (Boto3).
        - [x] **Step 2: Module 2 Refinement** (`app/services/user_service.py`)
            - [x] `create_user`: Add real call to `auth_service.admin_create_user`.
            - [x] `reset_password`: Add real call to `auth_service.admin_set_user_password`.
            - [x] `update_user`: Add real calls for disable/enable.
        - [x] **Step 3: Module 3 Finalization**
            - [x] Add `GET /stats/global` to `TenantService` & API.
            - [x] Add `PUT /{tenant_id}` (Update Settings) to `TenantService` & API.

    - [x] Module 3: Tenants (SaaS Admin) <!-- id: 49 -->
        > **Role**: SUPER_ADMIN only. Reference: `saas_tenant_admin_impl_plan.md` Section 1.
        - [x] **Data & Schemas** (`app/schemas/tenant.py`)
            - [x] Create Pydantic Models: `TenantCreate`, `TenantUpdate`, `TenantRead`.
        - [x] **Service Layer** (`app/services/tenant_service.py`)
            - [x] Implement `create_tenant_full(data)`: Transaction (Tenant + Institution + Admin User + Link).
            - [x] Implement `update_subscription(tenant_id, plan_id)`: Updates `subscription_id` and `settings`.
            - [x] Implement `toggle_tenant_status(tenant_id, status)`: Suspends access globally.
        - [x] **API Layer** (`app/api/v1/endpoints/tenants.py`)
            - [x] **Guard**: `PermissionGuard(required_roles=['SUPER_ADMIN'])`.
            - [x] **Endpoint**: `POST /` (Onboard new Hospital).
            - [x] **Endpoint**: `GET /` (Global List).
            - [x] **Endpoint**: `PUT /{id}/status` (Block Access).
            - [x] **Endpoint**: `PUT /{id}/subscription` (Renew/Change Plan).
        - [x] **AI Agent Tools** (`app/agent/tools/admin_tools.py`)
            - [x] Register Tool: `admin_create_tenant` (Power tool for Super Admin).

    - [ ] Module 4: Patients (History, Allergies, Docs) <!-- id: 50 -->
        > **Design**: See `modules_4_to_10_implementation_design.md` Section 1.
    - [/] Module 5: Appointments (Scheduler, Check-in) <!-- id: 51 -->
        > **Design**: See `modules_4_to_10_implementation_design.md` Section 2.
    - [ ] Module 6: Encounters (Vitals, Notes, Diagnoses) <!-- id: 52 -->
         > **Design**: See `modules_4_to_10_implementation_design.md` Section 3.
    - [ ] Module 7: Prescriptions (PDF, Drug Ref) <!-- id: 53 -->
         > **Design**: See `modules_4_to_10_implementation_design.md` Section 4.
    - [ ] Module 8 & 11: Inventory & Pharmacy (Stock, POS) <!-- id: 54 -->
         > **Design**: See `modules_4_to_10_implementation_design.md` Section 5.
    - [ ] Module 9: Billing (Invoices, Payments, Claims) <!-- id: 55 -->
         > **Design**: See `modules_4_to_10_implementation_design.md` Section 6.
    - [ ] Module 10: Lab (Orders, Results) <!-- id: 56 -->
         > **Design**: See `modules_4_to_10_implementation_design.md` Section 7.
    - [ ] AI Agent: Tool-calling implementation <!-- id: 57 -->
