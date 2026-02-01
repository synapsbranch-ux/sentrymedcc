import api from '@/lib/api';

export interface DashboardStats {
    total_staff: number;
    active_doctors: number;
    active_nurses: number;
    total_patients: number;
    total_appointments: number;
}

export async function getDashboardStats(): Promise<DashboardStats> {
    const response = await api.get('/dashboard/stats');
    return response.data;
}
