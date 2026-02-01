import api from '@/lib/api';

export interface Encounter {
    id: string;
    patient_id: string;
    appointment_id?: string;
    status: string;
    chief_complaint: string;
    subjective?: string;
    objective?: string;
    assessment?: string;
    plan?: string;
    created_at: string;
    provider_id?: string;
    encounter_type?: string;
    // Expanded fields for frontend compatibility
    patient_name?: string;
    provider_name?: string;
    vital_signs?: VitalsData;
    diagnoses?: DiagnosisData[];
    objective_notes?: string;
    assessment_notes?: string;
    plan_notes?: string;
}

export interface CreateEncounterData {
    patient_id: string;
    provider_id?: string;
    appointment_id?: string;
    encounter_type: string;
    chief_complaint: string;
    status?: 'in_progress' | 'completed';
    objective_notes?: string;
    assessment_notes?: string;
    plan_notes?: string;
    vital_signs?: VitalsData;
    diagnoses?: DiagnosisData[];
}

export interface VitalsData {
    bp_systolic?: number;
    bp_diastolic?: number;
    heart_rate?: number;
    temperature_c?: number;
    height_cm?: number;
    weight_kg?: number;
    spo2?: number;
    respiratory_rate?: number;
}

export interface DiagnosisData {
    icd10_code: string;
    description: string;
    type: 'primary' | 'secondary';
    status: 'active' | 'resolved' | 'chronic';
}

export interface SOAPUpdateData {
    subjective?: string;
    objective?: string;
    assessment?: string;
    plan?: string;
}

export async function getEncounters(params?: { patient_id?: string; skip?: number; limit?: number }) {
    const response = await api.get('/encounters/', { params });
    return response.data as Encounter[];
}

export async function createEncounter(data: CreateEncounterData) {
    const response = await api.post('/encounters/', data);
    return response.data;
}

export async function updateEncounter(id: string, data: Partial<Encounter> | Record<string, any>) {
    const response = await api.patch(`/encounters/${id}`, data);
    return response.data;
}

export async function getEncounter(id: string) {
    const response = await api.get(`/encounters/${id}`);
    return response.data;
}

export async function updateSOAP(id: string, soap: SOAPUpdateData) {
    const response = await api.patch(`/encounters/${id}/soap`, soap);
    return response.data;
}

export async function addVitals(id: string, vitals: VitalsData) {
    const response = await api.post(`/encounters/${id}/vitals`, vitals);
    return response.data;
}

export async function addDiagnosis(id: string, diagnosis: DiagnosisData) {
    const response = await api.post(`/encounters/${id}/diagnoses`, diagnosis);
    return response.data;
}

export async function searchDiagnoses(query: string) {
    const response = await api.get('/encounters/reference/icd10', { params: { q: query } });
    return response.data;
}
