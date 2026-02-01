# Walkthrough -## Phase 2.5: Security & Permission Engine (Completed)

We have successfully implemented and verified the **Role & Permission Engine**.

### 1. Data & Seeding
- **Infrastructure**: Added `UserInstitution` model for linking Users to Institutions (and thus Tenants).
- **Core Logic**: Implemented `ContextService` for tenant resolution and permission calculation.
- **Seeding**:
    - Created `scripts/seed_roles.py` to populate master Roles (SUPER_ADMIN, DOCTOR, NURSE, etc.).
    - Created `scripts/seed_test_data.py` to generate:
        - 2 Tenants (`tenant-a`, `tenant-b`).
        - Test Users: `doctor_a`, `nurse_a`, `doctor_b`, `super_admin`.
        - Linked users to appropriate tenants to verify isolation.

### 2. Validation Results
We executed two comprehensive test suites against the live environment:

#### A. Auth Endpoints (`tests/test_auth_endpoints.py`)
- **Login**: ✅ Verified Token generation via Cognito.
- **Public Access**: ✅ `GET /auth/manifest/tenant-a` returns branding settings without auth.
- **Protected Access**: ✅ `GET /auth/me` validates Token and returns User Profile.
    - *Fix Applied*: Updated `TokenPayload` model to handle missing email claims gracefully; added DB fallback for email lookup.

#### B. Permission Engine (`tests/test_permissions_engine.py`)
- **Tenant Isolation**: ✅ Confirmed `doctor_a` (Tenant A) is blocked from accessing Tenant B (403/404).
- **RBAC Enforcement**:
    - ✅ **Doctor**: Allowed to create prescriptions (`prescriptions:create` permission).
    - ✅ **Nurse**: Blocked from creating prescriptions (403 Forbidden).
- **Super Admin Bypass**:
    - ✅ Confirmed `Super Admin` can access Tenant B (even without explicit link) via global bypass.
    - *Fix Applied*: Patched `PermissionGuard` middleware to ensure bypass logic still hydrates Tenant Context correctly.

### 3. Key Artefacts Created
- `backend/app/core/middleware.py`: The robust `PermissionGuard`.
- `backend/app/services/context_service.py`: The logic brain for isolation/permissions.
- `backend/api/v1/endpoints/test_perms.py`: Temporary router for validating security rules.

## 1. Core Logic Results (`ContextService`)
**Logic Implemented**: `backend/app/services/context_service.py`
- [x] **Tenant Resolution**: Resolves Slug -> Tenant ID.
- [x] **Isolation Check**: Validates `Link(User -> Inst -> Tenant)` exists.
- [x] **Permissions**: Merges `Role.permissions` (Default) + `User.permissions_override`.

## 2. Branding Endpoint Results
**Endpoint**: `GET /api/v1/auth/manifest/{slug}`
- [x] Returns **Logo URL** & **Primary Color** (Login & Dashboard).
- [x] Returns **Module Flags** (e.g., `lab: true`).
- [x] Returns `404` if Tenant not found.

## 3. Database State
**Migrations Applied**:
1.  `9f6c86716e75`: Added `UserInstitution` table.
2.  `9c8d084a3d95`: Added `permissions` JSONB column to `SystemRole`.

**Seeding**:
- [x] Executed `seed_roles.py`.
- [x] **9 Roles Created/Updated**: `SUPER_ADMIN`, `TENANT_ADMIN`, `DOCTOR`, `NURSE`, `RECEPTIONIST`, `BILLING_AGENT`, `LAB_TECH`, `PHARMACIST`, `RADIOLOGIST`.
- [x] **Permissions Populated**: Full Granular Matrix (e.g., `prescriptions:create` = True for Doctor only).

## 4. Security Verification (`PermissionGuard`)
**Status**: Ready for Integration Testing.
- [x] **Guard**: Intercepts requests.
- [x] **Bypass**: `SUPER_ADMIN` code check active.
- [x] **Strict Mode**: Denies access if `UserInstitution` link is missing for the requested Tenant.

## Next Steps
Proceed to **Step 5: Validation**.
We need to write a test suite to prove:
1.  A user *cannot* access a tenant they don't belong to.
2.  A Nurse *cannot* create a prescription.
