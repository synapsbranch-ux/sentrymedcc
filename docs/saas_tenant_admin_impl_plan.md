# SaaS & Tenant Admin Implementation Plan (Modules 2 & 3)

> [!IMPORTANT]
> **Core Philosophy**: "Secure by Design, AI-Ready by Default."
> This plan details how we implement the high-privilege Admin Modules while ensuring strict isolation and making every feature accessible to our Autonomous Medical Agent.

---

## 1. Module 3: SaaS Admin (Super Admin)
**Actor**: `SUPER_ADMIN` (Global Scope)
**Responsibility**: Platform Health, Tenant Lifecycle, Global Revenue.

### 1.1 Features & Endpoints (`/api/v1/tenants`)

| Feature | Endpoint | Method | Input (Schema) | Output |
| :--- | :--- | :--- | :--- | :--- |
| **List Tenants** | `/` | `GET` | `page`, `limit` | List[`TenantRead`] (Inc. Status, Sub ID) |
| **Create Tenant** | `/` | `POST` | `TenantCreate` | `TenantRead` (Triggers Transaction) |
| **Manage Tenant**| `/{id}` | `PUT` | `TenantUpdate` | `TenantRead` |
| **Block Access** | `/{id}/status` | `PUT` | `{"status": "suspended"}` | `TenantRead` |
| **Renew Sub** | `/{id}/subscription` | `PUT` | `{"plan_id": "tier_pro"}` | `TenantRead` |
| **Reset Admin** | `/{id}/reset-admin` | `POST` | None | `{"temp_password": "..."}` |
| **Global Stats** | `/stats/global` | `GET` | `date_range` | `{"total_tenants": 12, "arr": 50000}` |

### 1.2 RBAC Enforcement (`PermissionGuard`)
*   **Guard Strategy**: `Depends(PermissionGuard(required_roles=["SUPER_ADMIN"]))`.
*   **Bypass**: The existing `PermissionGuard` already has a `SUPER_ADMIN` bypass logic. We will rely on this to allow access across ALL tenants.
*   **Security Note**: For `POST /tenants`, we must creating the following in a **Single Transaction**:
    1.  `Tenant` record (e.g., "North Hospital").
    2.  `Institution` record (e.g., "North Hospital Main Campus").
    3.  `SysUser` record (The initial "Tenant Admin" for that hospital).
    4.  `UserInstitution` link (Binding the admin to the hospital).

### 1.3 AI Agent Tool Exposure
The AI Agent needs to perform these tasks (e.g., "Create a new hospital instance for Client X").

*   **Tool Name**: `admin_create_tenant`
*   **Signature**: `create_tenant(name: str, admin_email: str, plan: str)`
*   **Implementation**: Wraps `TenantService.create_tenant()`.
*   **Safety**: The Tool Context will verify `agent.user.role == SUPER_ADMIN`.

---

## 2. Module 2: Tenant Admin (Hospital Admin)
**Actor**: `TENANT_ADMIN` (Local Scope)
**Responsibility**: Staff Management, Permission Tuning, Local Security.

### 2.1 Features & Endpoints (`/api/v1/users`)

| Feature | Endpoint | Method | Input (Schema) | Output |
| :--- | :--- | :--- | :--- | :--- |
| **List Staff** | `/` | `GET` | `role_filter` | List[`UserRead`] |
| **Create Staff** | `/` | `POST` | `UserCreate` | `UserRead` |
| **Update Staff** | `/{id}` | `PUT` | `UserUpdate` | `UserRead` |
| **Block User** | `/{id}/status` | `PUT` | `{"is_active": false}` | `UserRead` |
| **Force Pwd Reset**| `/{id}/password-reset` | `POST` | None | `{"temp_password": "..."}` |
| **Set Perms** | `/{id}/permissions` | `PUT` | `PermissionsUpdate` | `{"status": "updated"}` |

### 2.2 RBAC Enforcement (The Critical Part)
*   **Guard Strategy**: `Depends(PermissionGuard(required_permissions=["users:manage"]))`.
*   **Strict Isolation**: 
    - The `PermissionGuard` injects `request.state.tenant_id`.
    - **Crucial**: All DB queries in `UserService` MUST filter by this `tenant_id`.
    - *Example*: `select(SysUser).join(UserInstitution).where(UserInstitution.institution.tenant_id == request.state.tenant_id)`.
    - This ensures a Tenant Admin CANNOT list, see, or touch users from another tenant (even if they guess the ID).

### 2.3 AI Agent Tool Exposure
The AI Agent helps with onboarding (e.g., "Onboard Dr. Smith and Nurse Jones").

*   **Tool Name**: `staff_onboard_user`
*   **Signature**: `onboard_user(email: str, first_name: str, last_name: str, role: str)`
*   **Implementation**: Wraps `UserService.create_user()`.
*   **Safety**: 
    1. Agent receives `acting_as_user` (The Tenant Admin).
    2. Tool logic calls `UserService.create_user(..., tenant_id=acting_as_user.tenant_id)`.
    3. Isolation is preserved automatically.

---

## 3. Integration Strategy: AI Agent ("The Helper")

> **Constraint Checker**: We checked the database and found **no existing `plans` or `subscriptions` table**.
> **Strategy**: We will manage subscriptions via the `Tenant.subscription_id` string (mapped to hardcoded Plans in code) and `Tenant.settings` JSON.

We will use the **Google Agent Dev Kit (ADK)** pattern connected via the Backend.

#### 3.1 Architecture: Backend-Hosted Agent
The Frontend will NOT call tools directly. It will talk to a conversational endpoint.

1.  **Frontend**: Sends prompt to `POST /api/v1/agent/chat` with `{"message": "Add Dr. House to the staff"}`.
2.  **Backend (FastAPI)**:
    *   Receives request + Attached Cookie/JWT.
    *   Validates User via `get_current_user()`.
    *   Instantiates Agent with **User Context** (`agent = Agent(user=current_user)`).
    *   Passes prompt to Agent.
3.  **Agent (ADK)**:
    *   Analyzes intent.
    *   Calls Tool `onboard_user("house@med.com", ...)`
    *   **Tool Execution**: The tool implementation calls `UserService.create_user(..., tenant_id=current_user.tenant_id)`.
    *   **Security**: Since the `tenant_id` comes from the authenticated user context, `Dr. House` cannot be created in the wrong hospital.
4.  **Response**: Agent returns natural language: *"I've added Dr. House. He needs to check his email."*

#### 3.2 The "On Behalf Of" Pattern
The Agent is not a separate super-entity. It is a session proxy.

```python
# Conceptual Implementation in adk_tools/admin_tools.py

@tool
def onboard_new_staff(
    context: AgentContext, 
    email: str, 
    role: str,
    name: str
):
    """Creates a new staff member in the current hospital."""
    
    # 1. Recover the human user driving the agent
    current_user = context.user 
    
    # 2. Check Permissions (Re-using standard Permission logic)
    if not PermissionService.has_permission(current_user, "users:manage"):
        raise PermissionError("You do not have permission to add staff.")
        
    # 3. Execute Logic (Re-using standard Service logic)
    # The service automatically uses the user's tenant_id for isolation
    new_user = UserService.create_user(
        tenant_id=current_user.active_tenant_id,
        email=email,
        role=role,
        name=name
    )
    
    return f"Successfully created {role} {name} ({email})."
```

### 3.2 Benefits of this Approach
1.  **Zero Code Duplication**: API and Agent use the exact same `UserService`.
2.  **Unified Security**: `PermissionGuard` rules apply to both. If we fix a security bug in the Service, the Agent is fixed too.
3.  **Auditability**: We know exactly *which user* performed the action via the Agent.

---

## 4. Execution Steps

### Step 1: Pydantic Schemas (`app/schemas/`)
Define strict DTOs to validate inputs before they reach logic.
- `tenant.py`: `TenantCreate`, `TenantUpdate`, `TenantRead`.
- `user.py`: `UserCreate`, `UserUpdate`, `UserRead`, `UserPermissionsUpdate`.

### Step 2: Service Layer (`app/services/`)
Implement the business logic with transactional integrity.
- `tenant_service.py`: Handle the multi-table insert for new tenants.
- `user_service.py`: Handle user creation and the `UserInstitution` linking logic.

### Step 3: API Endpoints (`app/api/v1/endpoints/`)
Connect the HTTP layer to the Services, protected by `PermissionGuard`.
- `tenants.py`: Mount `/tenants`.
- `users.py`: Mount `/users`.

### Step 4: AI Tool Wrapping (`app/agent/tools/`)
Create the ADK Tool definitions mapping to the Services above.
