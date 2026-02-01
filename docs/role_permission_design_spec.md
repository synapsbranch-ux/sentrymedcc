# Role & Permission Engine Design Specification

> [!IMPORTANT]
> **Core Constraint**: `Cross-tenant login must not be possible.`
> **Dynamic Login**: Each Tenant has a unique entry point (Slug/Domain) with their own Branding.
> **Implementation Rule**: If a permission/logic is not explicitly listed here, it will NOT be implemented.

---

## 1. High-Level Concept

**Context-Aware Security Layer**:
The Security Context is determined by the intersection of **Who** (User) and **Where** (Tenant URL).

### 1.1 Tenant Resolution Strategy (The "Castle Gate")
Every backend request MUST go through this validation sequence:

1.  **Incoming Request**: `GET https://api.sentrymed.cc/v1/patients`
    *   Header `Authorization`: `Bearer <CognitoJWT>` (Identifies User)
    *   Header `X-Tenant-Slug`: `hopital-nord` (Identifies "Where")
2.  **Authentication (Cognito)**:
    *   Validate Signature, Issuer, Expiry.
    *   Extract `email` from JWT.
3.  **Isolation Check (The Guard)**:
    *   **Query**: Find `Tenant` where `slug` = `X-Tenant-Slug`. (If not found -> 404).
    *   **Membership Check**: Does `SysUser(email)` have a `UserInstitution` link to an `Institution` belonging to this `Tenant`?
    *   **Constraint**: `User.institutions.tenant_id` must MATCH `Request.tenant_id`.
    *   **Result**:
        *   **MATCH**: Request Allowed. Context Hydrated with `tenant_id`.
        *   **MISMATCH**: `403 Forbidden` (Silent rejection, do not reveal user exists elsewhere).
    *   *Note*: SaaS Admin can bypass this check if accessing `/tenants` endpoints, but NOT tenant-specific data endpoints.

### 1.2 Branding & Config
public endpoint `GET /auth/manifest/{slug}` allows the Frontend to pre-load branding.
*   **Source**: `tenants` table -> `settings` JSON column.
*   **Structure**:
    ```json
    {
      "branding": {
        "logo_url": "...",
        "primary_color": "#0055FF",
        "login_bg_url": "..."
      },
      "modules": { "lab": true, "pharmacy": false }
    }
    ```

---

## 2. Role Hierarchy & Definitions

We define a strict hierarchy. A User belongs to ONE Role per Tenant.

```mermaid
graph TD
    SA[SUPER_ADMIN] -->|Manages| TA[TENANT_ADMIN]
    TA -->|Manages| DOC[DOCTOR]
    TA -->|Manages| NUR[NURSE]
    TA -->|Manages| REC[RECEPTIONIST]
    TA -->|Manages| BIL[BILLING_AGENT]
    TA -->|Manages| LAB[LAB_TECH]
    TA -->|Manages| PHA[PHARMACIST]
    TA -->|Manages| RAD[RADIOLOGIST]
```

### Role Descriptions
*   **SUPER_ADMIN (SA)**: SentryMed internal staff. Can create Tenants. Global View.
*   **TENANT_ADMIN (TA)**: Hospital Director/IT. Manages local Users, Settings.
*   **DOCTOR (DOC)**: Full clinical access (Write Rx, Notes).
*   **NURSE (NUR)**: Clinical support (Vitals, Administer Meds). Read-only for Rx.
*   **RECEPTIONIST (REC)**: Scheduler, Check-in, Demographics. No Clinical Notes access.
*   **BILLING_AGENT (BIL)**: Invoices, Insurance. No Clinical Details (HIPAA Min).
*   **LAB_TECH (LAB)**: Lab Orders fulfillment.
*   **PHARMACIST (PHA)**: Inventory, Dispensing.
*   **RADIOLOGIST (RAD)**: Radiology only.

---

## 3. Data Model Implementation

### 3.1 The "User-Tenant" Link
**Chain**: `SysUser` -> `UserInstitution` -> `Institution` -> `Tenant`

**Rule**: A user account (Email) is confined to a single Tenant's scope.
*   *Allowed*: Dr. Smith works at 'North Hospital' and 'North Clinic' (Same Tenant).
*   *Blocked*: Dr. Smith cannot use the same account for 'South Hospital' (Different Tenant).

### 3.2 Tables Involved
*   `sys_users`: `id`, `email`, `role_id`
*   `roles`: `id`, `code`, `permissions` (The Default JSON)
*   **`user_institutions` (New)**: `user_id`, `institution_id` (The Physical Link)

---

## 4. Master Permission Matrix

### Module 1: Dashboard (KPIs) & Global Visibility
| Screen/Feature | TA | DOC | NUR | REC | BIL | LAB | PHA | RAD |
|:---|:---:|:---:|:---:|:---:|:---:|:---:|:---:|:---:|
| **Dashboard Access** | ✅ | ✅ | ✅ | ✅ | ✅ | ✅ | ✅ | ✅ |
| Global Stats (Rev/Count) | ✅ | ❌ | ❌ | ❌ | ❌ | ❌ | ❌ | ❌ |
| My Appts Widget | ✅ | ✅ | ✅ | ✅ | ❌ | ❌ | ❌ | ❌ |
| Pending Patients Widget | ✅ | ✅ | ✅ | ✅ | ❌ | ❌ | ❌ | ❌ |
| Stock Alerts Widget | ✅ | ❌ | ❌ | ❌ | ❌ | ✅ | ✅ | ❌ |
| Lab Results Widget | ❌ | ✅ | ❌ | ❌ | ❌ | ✅ | ❌ | ❌ |

### Module 4: Patients (`patients`)
| Permission Code | Description | TA | DOC | NUR | REC | BIL | LAB | PHA |
|:---|:---|:---:|:---:|:---:|:---:|:---:|:---:|:---:|
| `patients:list` | Search/List | ✅ | ✅ | ✅ | ✅ | 👁️ | 👁️ | 👁️ |
| `patients:view` | View Profile | ✅ | ✅ | ✅ | ✅ | 👁️ | 👁️ | 👁️ |
| `patients:create` | Create New | ✅ | ✅ | ✅ | ✅ | ❌ | ❌ | ❌ |
| `patients:update` | Edit Demographics | ✅ | ✅ | ✅ | ✅ | ❌ | ❌ | ❌ |
| `patients:delete` | Soft Delete | ✅ | ❌ | ❌ | ❌ | ❌ | ❌ | ❌ |
| `patients:history:view` | View Medical Hx | ✅ | ✅ | ✅ | ❌ | ❌ | ❌ | 👁️ |
| `patients:history:edit` | Edit Medical Hx | ❌ | ✅ | ❌ | ❌ | ❌ | ❌ | ❌ |
| `patients:allergies:edit` | Manage Allergies | ✅ | ✅ | ✅ | ❌ | ❌ | ❌ | 👁️ |

### Module 5: Appointments (`appointments`)
| Permission Code | Description | TA | DOC | NUR | REC |
|:---|:---|:---:|:---:|:---:|:---:|
| `appointments:list` | View Calendar | ✅ | ✅ | ✅ | ✅ |
| `appointments:create` | Book Appt | ✅ | ✅ | ✅ | ✅ |
| `appointments:update` | Reschedule | ✅ | ✅ | ✅ | ✅ |
| `appointments:cancel` | Cancel | ✅ | ✅ | ✅ | ✅ |
| `appointments:checkin` | Check-in Patient | ✅ | ✅ | ✅ | ✅ |
| `appointments:my` | View Own Calendar | ✅ | ✅ | ✅ | ✅ |

### Module 6: Encounters (`encounters`)
| Permission Code | Description | TA | DOC | NUR | REC |
|:---|:---|:---:|:---:|:---:|:---:|
| `encounters:list` | List Visits | ✅ | ✅ | ✅ | ❌ |
| `encounters:create` | Start Visit | ❌ | ✅ | ❌ | ❌ |
| `encounters:view` | View Details | ✅ | ✅ | ✅ | ❌ |
| `encounters:close` | Sign/Close | ❌ | ✅ | ❌ | ❌ |
| `vitals:record` | Take Vitals | ✅ | ✅ | ✅ | ❌ |
| `notes:create` | Write Clinical Note | ❌ | ✅ | ❌ | ❌ |
| `diagnoses:create` | Add ICD-10 | ❌ | ✅ | ❌ | ❌ |

### Module 7: Prescriptions (`prescriptions`)
| Permission Code | Description | TA | DOC | NUR | PH |
|:---|:---|:---:|:---:|:---:|:---:|
| `prescriptions:create` | Draft Rx | ❌ | ✅ | ❌ | ❌ |
| `prescriptions:sign` | Finalize Rx | ❌ | ✅ | ❌ | ❌ |
| `prescriptions:view` | View Rx | ✅ | ✅ | ✅ | ✅ |
| `prescriptions:cancel` | Void Rx | ❌ | ✅ | ❌ | ❌ |

### Module 8: Inventory (`inventory`)
| Permission Code | Description | TA | PH | LAB |
|:---|:---|:---:|:---:|:---:|
| `inventory:products:view` | View Catalog | ✅ | ✅ | 👁️ |
| `inventory:products:manage`| CRUD Products | ✅ | ✅ | ❌ |
| `inventory:stock:view` | View Levels | ✅ | ✅ | ✅ |
| `inventory:stock:adjust` | Manual Adjustment| ✅ | ✅ | ❌ |
| `inventory:stock:receive` | Receive PO | ✅ | ✅ | ✅ |

### Module 9: Billing (`billing`)
| Permission Code | Description | TA | BIL | REC | DOC |
|:---|:---|:---:|:---:|:---:|:---:|
| `billing:services:manage` | Charge Master | ✅ | 👁️ | 👁️ | 👁️ |
| `billing:invoices:list` | List Invoices | ✅ | ✅ | ✅ | 👁️ |
| `billing:invoices:create` | Generate Bill | ✅ | ✅ | ✅ | ✅ |
| `billing:invoices:void` | Void Bill | ✅ | ✅ | ❌ | ❌ |
| `billing:payments:record` | Take Payment | ✅ | ✅ | ✅ | ❌ |
| `billing:reports:view` | Financial Reps | ✅ | ✅ | ❌ | ❌ |

### Module 10: Laboratory (`lab`) [Addon]
| Permission Code | Description | DOC | LAB | NUR |
|:---|:---|:---:|:---:|:---:|
| `lab:orders:create` | Order Test | ✅ | ❌ | ❌ |
| `lab:orders:view` | View Queue | ✅ | ✅ | ✅ |
| `lab:samples:collect` | Barcode/Collect | ❌ | ✅ | ✅ |
| `lab:results:enter` | Input Values | ❌ | ✅ | ❌ |
| `lab:results:validate` | Release Results | ✅ | ✅ | ❌ |

### Module 11: Pharmacy (`pharmacy`)
| Permission Code | Description | PH | TA |
|:---|:---|:---:|:---:|
| `pharmacy:dispense` | Mark Dispensed | ✅ | ❌ |
| `pharmacy:pos:sell` | OTC Sale | ✅ | ❌ |

---

## 5. Security Guard Implementation (Middleware)

The `PermissionGuard` class in Python will now perform 3 distinct checks:
1.  **Authentication**: Is `user.is_active`?
2.  **Context/Isolation**: 
    -   Resolve Tenant from Slug.
    -   Verify `UserInstitution` link matches resolved Tenant.
    -   *Reject immediately if failing.*
3.  **Authorization**:
    -   Get `Role.permissions` (The Baseline).
    -   Merge `SysUser.permissions_override` (The Patch).
    -   Check if `required_permission` is present and `True`.

---
**This document is the Final Binding Specification.**
