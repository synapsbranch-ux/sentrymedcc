// Type definitions for mock data

export interface Patient {
    id: string;
    first_name: string;
    last_name: string;
    date_of_birth: string;
    gender: "male" | "female" | "other";
    phone: string;
    email: string;
    address: string;
    blood_type: string;
    allergies: string[];
    emergency_contact: string;
    insurance_id: string | null;
    created_at: string;
}

export interface Appointment {
    id: string;
    patient_id: string;
    patient_name: string;
    provider_id: string;
    provider_name: string;
    date: string;
    time: string;
    duration: number;
    type: string;
    status: "scheduled" | "checked_in" | "in_progress" | "completed" | "cancelled" | "no_show";
    reason: string;
    notes: string | null;
}

export interface VitalSigns {
    id: string;
    encounter_id: string;
    temperature: number;
    blood_pressure_systolic: number;
    blood_pressure_diastolic: number;
    heart_rate: number;
    respiratory_rate: number;
    oxygen_saturation: number;
    weight: number;
    height: number;
    recorded_at: string;
    recorded_by: string;
}

export interface Encounter {
    id: string;
    patient_id: string;
    patient_name: string;
    provider_id: string;
    provider_name: string;
    appointment_id: string | null;
    date: string;
    time: string;
    type: string;
    status: "in_progress" | "completed" | "cancelled";
    chief_complaint: string;
    vital_signs: VitalSigns | null;
    diagnosis: { code: string; description: string }[];
    notes: string;
    prescriptions: string[];
    lab_orders: string[];
    created_at: string;
    updated_at: string;
}

export interface PrescriptionItem {
    id: string;
    medication_id: string;
    medication_name: string;
    dosage: string;
    frequency: string;
    duration: string;
    quantity: number;
    instructions: string;
}

export interface Prescription {
    id: string;
    patient_id: string;
    patient_name: string;
    encounter_id: string | null;
    prescriber_id: string;
    prescriber_name: string;
    date: string;
    status: "pending" | "dispensed" | "cancelled" | "expired";
    items: PrescriptionItem[];
    notes: string;
    created_at: string;
}

export interface LabResultComponent {
    name: string;
    value: string;
    unit: string;
    reference_range: string;
    status: "normal" | "low" | "high" | "critical";
}

export interface LabResult {
    id: string;
    order_id: string;
    test_code: string;
    test_name: string;
    components: LabResultComponent[];
    status: "pending" | "completed";
    performed_at: string;
    performed_by: string;
}

export interface LabOrder {
    id: string;
    patient_id: string;
    patient_name: string;
    encounter_id: string | null;
    ordering_provider_id: string;
    ordering_provider_name: string;
    tests: { code: string; name: string }[];
    priority: "routine" | "urgent" | "stat";
    status: "pending" | "in_progress" | "completed" | "cancelled";
    results: LabResult[];
    ordered_at: string;
    notes: string;
}

export interface InventoryItem {
    id: string;
    medication_id: string;
    name: string;
    category: string;
    quantity: number;
    unit: string;
    lot_number: string;
    expiry_date: string;
    reorder_level: number;
    location: string;
    last_updated: string;
}

export interface Invoice {
    id: string;
    patient_id: string;
    patient_name: string;
    encounter_id: string | null;
    date: string;
    due_date: string;
    status: "draft" | "pending" | "paid" | "partial" | "overdue" | "cancelled";
    subtotal: number;
    tax: number;
    discount: number;
    total: number;
    paid_amount: number;
    balance: number;
    items: InvoiceItem[];
    payments: Payment[];
    created_at: string;
}

export interface InvoiceItem {
    id: string;
    description: string;
    quantity: number;
    unit_price: number;
    total: number;
    category: "consultation" | "procedure" | "medication" | "lab" | "other";
}

export interface Payment {
    id: string;
    invoice_id: string;
    amount: number;
    method: "cash" | "card" | "mobile" | "insurance" | "bank_transfer";
    reference: string;
    date: string;
    received_by: string;
}

export type UserRole = "doctor" | "nurse" | "receptionist" | "pharmacist" | "lab_technician" | "billing_clerk" | "admin";

// Alias for backward compatibility
export type Role = UserRole;

export interface User {
    id: string;
    username: string;
    email: string;
    first_name: string;
    last_name: string;
    role: UserRole;
    department: string;
    avatar: string | null;
    created_at: string;
}
