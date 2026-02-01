import api from '@/lib/api';

export interface Appointment {
    id: string;
    patient_id: string;
    provider_id: string;
    start_time: string;
    end_time: string;
    type: string;
    status: 'scheduled' | 'confirmed' | 'checked_in' | 'in_progress' | 'completed' | 'cancelled' | 'no_show';
    reason: string;
    notes?: string;
    patient_name?: string;
    provider_name?: string;
    created_at?: string;
}

export interface CreateAppointmentData {
    patient_id: string;
    provider_id: string;
    start_time: string;
    end_time: string;
    type: string;
    reason: string;
    notes?: string;
}

export async function getAppointments(params?: { start_date?: string; end_date?: string; provider_id?: string }) {
    const response = await api.get('/appointments/', { params });
    return response.data as Appointment[];
}

export async function createAppointment(data: CreateAppointmentData) {
    const response = await api.post('/appointments/', data);
    return response.data;
}

export async function checkInAppointment(id: string) {
    const response = await api.post(`/appointments/${id}/check-in`);
    return response.data;
}

export async function cancelAppointment(id: string) {
    const response = await api.post(`/appointments/${id}/cancel`);
    return response.data;
}

export async function getAppointment(id: string) {
    const response = await api.get(`/appointments/${id}`);
    return response.data as Appointment;
}
