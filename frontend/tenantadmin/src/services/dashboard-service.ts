import api from "@/lib/api"

export interface DashboardStats {
    total_staff: number
    active_doctors: number
    active_nurses: number
    total_patients: number
    total_appointments: number
}

export const dashboardService = {
    getStats: async () => {
        const response = await api.get<DashboardStats>("/dashboard/stats")
        return response.data
    }
}
