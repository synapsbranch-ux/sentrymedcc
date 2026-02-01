import api from '@/lib/api';

export interface PrescriptionItem {
    id?: string;
    drug_id: string;
    drug_name: string;
    dosage: string;
    frequency: string;
    duration: string;
    quantity: number;
    instructions?: string;
}

export interface Prescription {
    id: string;
    patient_id: string;
    encounter_id?: string;
    provider_id: string;
    status: 'draft' | 'signed' | 'dispensed' | 'cancelled';
    notes?: string;
    items: PrescriptionItem[];
    created_at: string;
    patient_name?: string;
}

export interface CreatePrescriptionData {
    patient_id: string;
    encounter_id?: string;
    notes?: string;
    items: PrescriptionItem[];
}

export async function getPrescriptions(params?: { patient_id?: string }) {
    const response = await api.get('/prescriptions/', { params });
    return response.data as Prescription[];
}

export async function getPrescription(id: string) {
    const response = await api.get(`/prescriptions/${id}`);
    return response.data as Prescription;
}

export async function createPrescription(data: CreatePrescriptionData) {
    const response = await api.post('/prescriptions/', data);
    return response.data;
}

export async function signPrescription(id: string) {
    const response = await api.post(`/prescriptions/${id}/sign`);
    return response.data;
}

export async function searchDrugs(query: string) {
    const response = await api.get('/prescriptions/reference/drugs', { params: { search: query } });
    return response.data;
}
