import api from "@/lib/api"

export interface Role {
    id: string
    name: string
    code: string
    description?: string
    is_system: boolean
    permissions: Record<string, boolean>
}

export const roleService = {
    async listRoles(): Promise<Role[]> {
        const response = await api.get<Role[]>("/roles/")
        return response.data
    }
}

// Extracted from backend/scripts/seed_roles.py
// This serves as the source of truth for available permissions until a dedicated metadata API exists.
export const AVAILABLE_PERMISSIONS = [
    // Dashboard
    "dashboard:access",
    "dashboard:widgets:my_appts",
    "dashboard:widgets:pending_patients",
    "dashboard:widgets:stock_alerts",
    "dashboard:widgets:lab_results",
    "dashboard:stats:global",

    // Users
    "users:manage",

    // Patients
    "patients:list",
    "patients:view",
    "patients:create",
    "patients:update",
    "patients:delete",
    "patients:history:view",
    "patients:history:edit",
    "patients:allergies:edit",

    // Appointments
    "appointments:list",
    "appointments:create",
    "appointments:update",
    "appointments:cancel",
    "appointments:checkin",
    "appointments:my",

    // Encounters
    "encounters:list",
    "encounters:create",
    "encounters:view",
    "encounters:close",

    // Clinical
    "vitals:record",
    "notes:create",
    "diagnoses:create",

    // Prescriptions
    "prescriptions:create",
    "prescriptions:sign",
    "prescriptions:view",
    "prescriptions:cancel",

    // Billing
    "billing:invoices:list",
    "billing:invoices:create",
    "billing:invoices:void",
    "billing:payments:record",
    "billing:services:manage",
    "billing:reports:view",

    // Inventory
    "inventory:products:view",
    "inventory:products:manage",
    "inventory:stock:view",
    "inventory:stock:adjust",
    "inventory:stock:receive",

    // Lab
    "lab:orders:create",
    "lab:orders:view",
    "lab:samples:collect",
    "lab:results:enter",
    "lab:results:validate",

    // Pharmacy
    "pharmacy:dispense",
    "pharmacy:pos:sell"
]
