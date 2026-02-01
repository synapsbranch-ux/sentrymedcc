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
