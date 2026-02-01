import api from "@/lib/api"
import type { Role } from "./role-service"

export interface StaffMember {
    id: string
    email: string
    first_name: string
    last_name: string
    role?: Role // Nested object from backend
    role_id: string // UUID
    is_active: boolean
    last_login?: string
    created_at?: string
    permissions_override?: Record<string, boolean>
}

export interface CreateStaffInput {
    email: string
    first_name: string
    last_name: string
    role_code: string // Matches backend UserCreate.role_code
    password?: string // Required for creation
}

export interface UpdateStaffInput {
    first_name?: string
    last_name?: string
    role_id?: string
    is_active?: boolean
}

export interface UpdatePermissionsInput {
    permissions_override: Record<string, boolean>
}

export const staffService = {
    listStaff: async () => {
        const response = await api.get<StaffMember[]>("/users/")
        return response.data
    },

    createStaff: async (data: CreateStaffInput) => {
        const response = await api.post<StaffMember>("/users/", data)
        return response.data
    },

    updateStaff: async (id: string, data: UpdateStaffInput) => {
        const response = await api.put<StaffMember>(`/users/${id}`, data)
        return response.data
    },

    updateStatus: async (id: string, is_active: boolean) => {
        // Backend expects body embed: { "is_active": true }
        const response = await api.put<StaffMember>(`/users/${id}/status`, { is_active })
        return response.data
    },

    updatePermissions: async (id: string, permissions: Record<string, boolean>) => {
        const response = await api.put<StaffMember>(`/users/${id}/permissions`, { permissions_override: permissions })
        return response.data
    },

    resetPassword: async (id: string) => {
        const response = await api.post<{ temporary_password: string }>(`/users/${id}/password-reset`)
        return response.data
    },

    // Future: update role, etc.
}
