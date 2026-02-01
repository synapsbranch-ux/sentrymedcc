# SentryMed.cc - Advanced Implementation Design: Modules 4-10

> [!IMPORTANT]
> **Directive**: This document serves as the **SINGLE SOURCE OF TRUTH** for the implementation of Modules 4 through 10.
> **Philosophy**: Zero Placeholders. Strict Types. Production Ready. "The SentryMed Standard".

---

## Module 4: Patients (Medical Records)

**Objective**: Comprehensive Patient Management with strict HIPAA/GDPR compliance and RBAC visibility.

### 1. Data Models (`app/models/patient.py`)

| Model | Table | Fields (Detail) | Relationships |
| :--- | :--- | :--- | :--- |
| **Patient** | `patients` | `id(UUID)`, `first_name`, `last_name`, `dob`, `gender`, `mrn` (unique per tenant), `email`, `phone`, `address`, `emergency_contact`, `insurance_provider`, `insurance_policy_no`, `created_at`, `updated_at`, `tenant_id` | `medical_history`, `allergies`, `documents`, `appointments`, `encounters`, `invoices` |
| **MedicalHistory** | `medical_history` | `id`, `patient_id`, `category` (Condition, Surgery, Family), `description`, `date_onset`, `status` (Active, Resolved), `audit_created_by` | `patient` |
| **Allergy** | `allergies` | `id`, `patient_id`, `allergen` (Drug, Food, Env), `reaction`, `severity` (Mild, Moderate, Severe), `verification_status` | `patient` |
| **PatientDocument** | `patient_documents` | `id`, `patient_id`, `title`, `file_type` (PDF, DICOM, JPG), `s3_key`, `uploaded_by`, `uploaded_at` | `patient` |

### 2. API Schema (`app/schemas/patient.py`)
- **PatientCreate**: Core fields. `mrn` auto-generated if null? Better to auto-generate in Service using a sequencer.
- **PatientRead**: Includes computed `age`. Excludes sensitive internal flags.
- **PatientDetail**: `PatientRead` + list of active allergies/conditions (summary).

### 3. Service Layer (`app/services/patient_service.py`)
- `create_patient(data) -> Patient`:
  - **Logic**: Generate MRN (e.g., `P-{YYYY}-{SEQ}`). Check for duplicate (First + Last + DOB).
- `get_patient_full_history(id) -> dict`:
  - **Logic**: Aggregate History, Allergies, Encounters (summary), and Vitals (latest).
- `upload_document(id, file)`:
  - **Logic**: Stream to S3 (encrypted). Store metadata. Return signed URL for viewing.

### 4. Endpoints (`app/api/v1/endpoints/patients.py`)

| Method | Path | Role | Logic |
| :--- | :--- | :--- | :--- |
| **GET** | `/` | `DR,NU,RE,BA` | Paginated list. Filter by name, MRN, provider. |
| **POST** | `/` | `RE,DR,NU` | Create patient. Duplicate check strictly enforced. |
| **GET** | `/{id}` | `DR,NU,RE,BA` | Full profile. Audit log access. |
| **GET** | `/{id}/history` | `DR,NU` | Returns Medical History list. |
| **POST** | `/{id}/history` | `DR` | Add condition/history. |
| **POST** | `/{id}/documents` | `DR,NU,RE` | Upload file. |

---

## Module 5: Appointments & Scheduler

**Objective**: Complex scheduling with conflict detection and status workflow.

### 1. Data Models (`app/models/appointment.py`)

| Model | Table | Fields | Relationships |
| :--- | :--- | :--- | :--- |
| **Appointment** | `appointments` | `id`, `tenant_id`, `patient_id`, `staff_id` (Provider/Doctor), `start_time`, `end_time`, `type` (Consultation, Follow-up, Procedure), `status` (Scheduled, Confirmed, Checked-In, In-Progress, Completed, Cancelled, No-Show), `reason`, `notes` | `patient`, `doctor` (SysUser), `encounter` (1:1 optional) |

### 2. Service Layer (`app/services/appointment_service.py`)
- `create_appointment(data)`:
  - **Conflict Check**: `SELECT * FROM appointments WHERE staff_id = X AND (start < req_end AND end > req_start)`.
  - **Logic**: If conflict -> Raise 409. Else create. Send Email/SMS Notification (via EventBus).
- `check_in(id)`:
  - **Logic**: State -> `CHECKED_IN`. Trigger "Patient Waiting" alert to Doctor.

### 3. Endpoints (`app/api/v1/endpoints/appointments.py`)

| Method | Path | Role | Logic |
| :--- | :--- | :--- | :--- |
| **GET** | `/` | `RE,DR,NU` | Date Range Filter (start, end). Staff Filter. |
| **POST** | `/` | `RE` | Create. Strict Conflict Check. |
| **POST** | `/{id}/checkin` | `RE` | Updates status. |
| **GET** | `/my` | `DR` | Shortcut for `GET /?staff_id=me`. |

---

## Module 6: Encounters (Clinical)

**Objective**: The core of the EHR. Documentation of the visit.

### 1. Data Models (`app/models/clinical.py`)

| Model | Table | Fields | Relationships |
| :--- | :--- | :--- | :--- |
| **Encounter** | `encounters` | `id`, `tenant_id`, `appointment_id` (optional), `patient_id`, `provider_id`, `start_time`, `end_time`, `chief_complaint`, `subjective` (notes), `objective` (notes), `assessment` (notes), `plan` (notes), `status` (Draft, Signed), `billing_code` (ICD/CPT) | `vitals`, `diagnoses`, `prescriptions` |
| **VitalSign** | `vital_signs` | `id`, `encounter_id`, `height`, `weight`, `bmi` (computed?), `systolic`, `diastolic`, `heart_rate`, `temp_c`, `spo2`, `respiratory_rate`, `recorded_at` | `encounter` |
| **Diagnosis** | `diagnoses` | `id`, `encounter_id`, `icd10_code`, `description`, `type` (Primary, Secondary), `status` (Active, Rule-out) | `encounter` |

### 2. Service Layer (`app/services/clinical_service.py`)
- `start_encounter(patient_id, provider_id)`:
  - Creates Encounter in `DRAFT`.
- `sign_encounter(id)`:
  - **Logic**: Locks the record. Status -> `SIGNED`. Generating Billing Invoice (optional auto-trigger).
- `calculate_bmi(height, weight)`: Helper utility for Vitals.

### 3. Endpoints (`app/api/v1/endpoints/encounters.py`)

| Method | Path | Role | Logic |
| :--- | :--- | :--- | :--- |
| **POST** | `/` | `DR` | Start new encounter (usually from Appointment or Patient). |
| **POST** | `/{id}/vitals` | `NU,DR` | Add vitals. |
| **POST** | `/{id}/diagnoses` | `DR` | Add diagnosis (ICD-10 search pending ref table). |
| **POST** | `/{id}/close` | `DR` | Sign & Lock. |
| **GET** | `/reference/icd10` | `DR` | Search ICD codes (fuzzy search). |

---

## Module 7: Prescriptions

**Objective**: e-Prescribing with drug reference and inventory awareness.

### 1. Data Models (`app/models/prescription.py`)

| Model | Table | Fields | Relationships |
| :--- | :--- | :--- | :--- |
| **Prescription** | `prescriptions` | `id`, `tenant_id`, `encounter_id`, `patient_id`, `prescriber_id`, `status` (Draft, Signed, Dispensed, Cancelled), `issued_at`, `notes` | `items` |
| **PrescriptionItem** | `prescription_items`| `id`, `prescription_id`, `drug_name`, `drug_ref_id` (optional), `dosage` (e.g. 500mg), `frequency` (e.g. BID), `duration` (e.g. 7 days), `quantity` (total pills), `instructions` |  |

### 2. Service Layer (`app/services/prescription_service.py`)
- `create_prescription(data)`: Draft mode.
- `sign_prescription(id)`:
  - **Logic**: Locks record. Generates PDF. If internal pharmacy -> Pushes to `pharmacy_queue`.
- `generate_pdf(id)`: Returns PDF blob/url.

### 3. Endpoints (`app/api/v1/endpoints/prescriptions.py`)

| Method | Path | Role | Logic |
| :--- | :--- | :--- | :--- |
| **POST** | `/{id}/items` | `DR` | Add line item. |
| **POST** | `/{id}/sign` | `DR` | Commit. Triggers Pharmacy workflow. |
| **GET** | `/{id}/pdf` | `DR,PH` | Render PDF template. |

---

## Module 8 & 11: Inventory & Pharmacy

**Objective**: Stock management and internal pharmacy dispensing.

### 1. Data Models (`app/models/inventory.py`)

| Model | Table | Fields | Relationships |
| :--- | :--- | :--- | :--- |
| **Product** | `products` | `id`, `tenant_id`, `name`, `generic_name`, `sku`, `manufacturer`, `unit_price`, `reorder_level` | `stock` |
| **InventoryStock** | `inventory_stock` | `id`, `product_id`, `batch_number`, `expiry_date`, `quantity_on_hand`, `location_zone` | `product` |
| **StockMovement** | `stock_movements` | `id`, `product_id`, `change_qty` (+/-), `type` (Received, Dispensed, Adjusted, Expired), `reference_id` (e.g. Rx ID), `performed_by` | `product` |

### 2. Service Layer (`app/services/inventory_service.py`)
- `adjust_stock(product_id, delta, reason)`:
  - **Transaction**: Update `InventoryStock.quantity_on_hand`. Log `StockMovement`.
  - **Alert**: If qty < reorder_level -> Create Notification.
- `dispense_prescription(rx_id)`:
  - **Logic**: For each item in Rx, find matching Product. Deduct Stock. Update Rx Status -> `DISPENSED`.

### 3. Endpoints (`app/api/v1/endpoints/inventory.py` & `pharmacy.py`)

| Method | Path | Role | Logic |
| :--- | :--- | :--- | :--- |
| **POST** | `/pharmacy/dispense` | `PH` | Input: `{rx_id}`. Validation: Check stock availability. Execution: Deduct stock, update Rx. |
| **GET** | `/stock/alerts` | `PH` | Products below safety stock. |

---

## Module 9: Billing

**Objective**: Revenue cycle management.

### 1. Data Models (`app/models/billing.py`)

| Model | Table | Fields | Relationships |
| :--- | :--- | :--- | :--- |
| **Invoice** | `invoices` | `id`, `tenant_id`, `patient_id`, `encounter_id` (opt), `total_amount`, `paid_amount`, `balance_due`, `status` (Draft, Issued, Paid, Partial, Void), `due_date` | `items`, `payments` |
| **InvoiceItem** | `invoice_items` | `id`, `invoice_id`, `description`, `service_code`, `unit_price`, `quantity`, `total` | |
| **Payment** | `payments` | `id`, `invoice_id`, `amount`, `method` (Cash, Card, Ins), `transaction_ref`, `recorded_by` | |

### 2. Service Layer (`app/services/billing_service.py`)
- `create_invoice(patient_id, services=[])`: Generates totals.
- `record_payment(invoice_id, amount, method)`:
  - **Logic**: Add Payment record. Update `paid_amount` and `balance_due` on Invoice.
  - If `balance_due` <= 0 -> Status = `PAID`.
  - Generate Receipt PDF.

### 3. Endpoints (`app/api/v1/endpoints/billing.py`)

| Method | Path | Role | Logic |
| :--- | :--- | :--- | :--- |
| **POST** | `/invoices` | `BA,DR` | Create invoice. |
| **POST** | `/invoices/{id}/payment` | `BA` | Accept money. |
| **GET** | `/invoices/{id}/pdf` | `BA` | Invoice PDF. |

---


## Module 10: Laboratory (Detailed)

**Objective**: Comprehensive Lab Management with strict Reference Data for input validation and automatic flagging.

### 1. Data Models (`app/models/lab.py`)

| Model | Table | Fields | Relationships |
| :--- | :--- | :--- | :--- |
| **LabOrder** | `lab_orders` | `id`, `tenant_id`, `patient_id`, `requester_id`, `status` (Ordered, Collected, Analyzed, Verified), `priority` | `tests`, `samples` |
| **LabSample** | `lab_samples` | `id`, `order_id`, `sample_type_id`, `barcode`, `collected_at`, `collected_by` | `sample_type` (Ref) |
| **LabResult** | `lab_results` | `id`, `order_test_id`, `technician_id`, `verified_by`, `verified_at`, `comments` | `values` |
| **LabResultValue**| `lab_result_values`| `id`, `result_id`, `parameter_id`, `value_str` (The input), `value_num` (Mapped for analysis), `flag` (H/L/N/Panic) | `parameter` (Ref) |

### 2. Reference Models (The "Knowledge Base")
**Crucial for the input process**: These tables define *what* fields appear when entering results.

- **RefLabTest**: The sellable unit (e.g., "Complete Blood Count").
  - `id`, `code` (CPT/LOINC), `name`, `sample_type_required`.
- **RefLabParameter**: The meaningful data points (e.g., "Hemoglobin", "WBC").
  - `id`, `test_id` (Parent), `name`, `unit` (g/dL), `input_type` (Numeric, Text, Select), `options` (for Select).
- **RefLabRange**: Reference ranges for auto-flagging.
  - `id`, `parameter_id`, `gender` (M/F/All), `age_min`, `age_max`, `min_value`, `max_value`, `panic_min`, `panic_max`.

### 3. Service Layer (`app/services/lab_service.py`)
- `get_order_entry_schema(test_id)`:
  - **Logic**: Returns the form definition for the UI. "For Test 'CBC', show fields: Hgb (g/dL), Hct (%), etc."
- `enter_results(order_id, values: Dict[param_id, value])`:
  - **Logic**:
    1. Iterate validation against `RefLabParameter` (Type check).
    2. Lookup `RefLabRange` matching Patient's Age/Gender.
    3. Determine Flag (Normal, High, Low, Panic).
    4. Save to `LabResultValue`.
- `auto_release_results(order_id)`:
  - If all values are Normal -> Auto-verify (configurable). Else require Manager review.

### 4. Endpoints (`app/api/v1/endpoints/lab.py`)

| Method | Path | Role | Logic |
| :--- | :--- | :--- | :--- |
| **GET** | `/reference/tests` | `DR,LT` | Catalog of available exams. |
| **GET** | `/orders/{id}/entry-form`| `LT` | **Dynamic Form**: Returns list of params/inputs needed for this order. |
| **POST** | `/orders/{id}/results` | `LT` | Submit raw data. Service calculates Flags. |

---

## Infrastructure & Communications

### Email Service (Resend)
**Objective**: All system notifications use **Resend** (Transaction-only).

- **Provider**: `Resend` (API Key via Env).
- **Service**: `app/services/email_service.py` -> `EmailService.send(to, template_alias, data)`.
- **Templates**:
  - `invite_staff`: Branding + Password Link.
  - `appointment_confirm`: Date/Time/Location.
  - `lab_results_ready`: "Your results are ready" (No PHI in email).
  - `invoice_due`: Payment link.

---

## Cross-Cutting Concerns

1.  **AI Integration**:
    -   **Context**: Agent needs access to `PatientProfile`, `LastVitals`, `PendingLabs`.
    -   **Tools**: `search_patient`, `book_appointment`, `get_drug_interactions`, `check_stock`.
2.  **Strict Security**:
    -   **Tenant Isolation**: All queries MUST filter by `tenant_id`.
    -   **Permissions**: Stick to the `PermissionGuard` matrix defined in endpoints.

