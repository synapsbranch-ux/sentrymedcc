import api from '@/lib/api';

export interface Patient {
    id: string;
    mrn: string;
    first_name: string;
    last_name: string;
    date_of_birth: string;
    gender: string;
    email?: string;
    phone?: string;
    address?: string;
    emergency_contact?: string;
    blood_type?: string;
    allergies?: string[];
    age?: number;
}

export async function getPatients(params?: { skip?: number; limit?: number; search?: string }) {
    const response = await api.get('/patients/', { params });
    return response.data as Patient[];
}

export async function getPatient(id: string) {
    const response = await api.get(`/patients/${id}`);
    return response.data as Patient;
}

export async function createPatient(data: Omit<Patient, 'id' | 'mrn' | 'age'>) {
    const response = await api.post('/patients/', data);
    return response.data;
}

export async function updatePatient(id: string, data: Partial<Patient>) {
    const response = await api.put(`/patients/${id}`, data);
    return response.data;
}
