from sqlmodel import SQLModel
from app.models import *

print("Verifying Extended SQLModel Registry...")
table_names = sorted(list(SQLModel.metadata.tables.keys()))
print(f"Found {len(table_names)} tables in metadata.")

required_tables = [
    # Core
    "tenants", "institutions", "sys_users", "roles", 
    # Clinical
    "patients", "medical_history", "allergies", "patient_documents",
    "appointments", "encounters", "vital_signs", "diagnoses",
    # Pharmacy & Inventory
    "prescriptions", "prescription_items",
    "products", "inventory_stock", "stock_movements",
    # Billing
    "invoices", "payments", "billing_services", "insurance_claims",
    # Lab (Detailed)
    "lab_orders", "lab_order_tests", "lab_samples", "lab_results", "lab_result_values",
    # AI & Support
    "ai_chat_sessions", "ai_chat_messages",
    "support_tickets", "ticket_messages",
    # Refs
    "ref_drugs", "ref_icd10", "ref_lab_tests", "ref_lab_parameters"
]

missing = [t for t in required_tables if t not in table_names]
if missing:
    print(f"\nCRITICAL: Missing tables in metadata: {missing}")
    exit(1)
else:
    print(f"\nSUCCESS: All {len(required_tables)} required tables are present in SQLModel metadata.")
