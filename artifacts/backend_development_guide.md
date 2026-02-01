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
