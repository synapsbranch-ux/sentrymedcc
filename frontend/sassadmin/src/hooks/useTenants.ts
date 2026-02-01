import { useState, useCallback } from "react"
import api from "@/lib/api"
import { toast } from "sonner"

// Types based on backend/app/schemas/tenant.py
export interface Tenant {
    id: string
    name: string
    slug: string
    status: "active" | "suspended"
    subscription_id?: string | null
    subscription_start_date?: string | null
    subscription_end_date?: string | null
    settings?: Record<string, any>
    admin_email?: string
}

export interface TenantCreateData {
    name: string
    slug: string
    admin_email: string
    admin_name: string
    admin_password: string
    plan_id?: string
    settings?: Record<string, any>
}

export interface TenantUpdateData {
    name?: string
    slug?: string
    admin_email?: string
    status?: "active" | "suspended"
    subscription_id?: string
    subscription_start_date?: string
    subscription_end_date?: string
    settings?: Record<string, any>
}

export interface ResetAdminResponse {
    status: string
    email: string
    temporary_password: string
}

export function useTenants() {
    const [tenants, setTenants] = useState<Tenant[]>([])
    const [isLoading, setIsLoading] = useState(false)

    const fetchTenants = useCallback(async () => {
        setIsLoading(true)
        try {
            const response = await api.get<Tenant[]>("/tenants/")
            setTenants(response.data)
        } catch (error) {
            toast.error("Failed to fetch tenants")
            console.error(error)
        } finally {
            setIsLoading(false)
        }
    }, [])

    const createTenant = async (data: TenantCreateData) => {
        try {
            const response = await api.post<Tenant>("/tenants/", data)
            setTenants((prev) => [...prev, response.data])
            toast.success("Tenant created successfully")
            return response.data
        } catch (error: any) {
            const msg = error.response?.data?.detail || "Failed to create tenant"
            toast.error(msg)
            throw error
        }
    }

    const toggleStatus = async (id: string, status: "active" | "suspended") => {
        try {
            // Backend expects: status: TenantStatus = Body(..., embed=True)
            // So body should be { status: "active" }
            const response = await api.put<Tenant>(`/tenants/${id}/status`, { status })

            setTenants((prev) =>
                prev.map((t) => (t.id === id ? response.data : t))
            )
            toast.success(`Tenant ${status === 'active' ? 'activated' : 'suspended'}`)
            return response.data
        } catch (error: any) {
            toast.error("Failed to update status")
            throw error
        }
    }

    const resetAdminPassword = async (id: string) => {
        try {
            const response = await api.post<ResetAdminResponse>(`/tenants/${id}/reset-admin`)
            return response.data
        } catch (error: any) {
            const msg = error.response?.data?.detail || "Failed to reset password"
            toast.error(msg)
            throw error
        }
    }

    const updateSubscription = async (id: string, plan: string) => {
        try {
            // Backend expects: plan: SubscriptionPlan = Body(..., embed=True)
            const response = await api.put<Tenant>(`/tenants/${id}/subscription`, { plan })

            setTenants((prev) =>
                prev.map((t) => (t.id === id ? response.data : t))
            )
            toast.success("Subscription updated")
            return response.data
        } catch (error: any) {
            toast.error("Failed to update subscription")
            throw error
        }
    }

    const updateTenant = async (id: string, data: TenantUpdateData) => {
        try {
            const response = await api.put<Tenant>(`/tenants/${id}`, data)
            setTenants((prev) =>
                prev.map((t) => (t.id === id ? response.data : t))
            )
            toast.success("Tenant updated")
            return response.data
        } catch (error: any) {
            const msg = error.response?.data?.detail || "Failed to update tenant"
            toast.error(msg)
            throw error
        }
    }

    const uploadLogo = async (tenantId: string, file: File) => {
        try {
            const formData = new FormData()
            formData.append('file', file)
            const response = await api.post<{ logo_url: string }>(`/tenants/${tenantId}/logo`, formData, {
                headers: { 'Content-Type': 'multipart/form-data' }
            })

            // Optimistic update
            setTenants((prev) =>
                prev.map((t) => {
                    if (t.id === tenantId) {
                        const newSettings = t.settings ? { ...t.settings } : {}
                        if (!newSettings.branding) newSettings.branding = {}
                        newSettings.branding.logo_url = response.data.logo_url
                        return { ...t, settings: newSettings }
                    }
                    return t
                })
            )

            toast.success("Logo uploaded successfully")
            return response.data.logo_url
        } catch (error: any) {
            const msg = error.response?.data?.detail || "Failed to upload logo"
            toast.error(msg)
            throw error
        }
    }

    return {
        tenants,
        isLoading,
        fetchTenants,
        createTenant,
        toggleStatus,
        resetAdminPassword,
        updateSubscription,
        updateTenant,
        uploadLogo
    }
}
