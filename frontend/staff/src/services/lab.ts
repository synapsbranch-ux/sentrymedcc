import api from '@/lib/api';

export interface LabTest {
    id: string;
    name: string;
    code: string;
    category: string;
}

export interface LabOrder {
    id: string;
    patient_id: string;
    encounter_id?: string;
    ordering_provider_id: string;
    status: 'pending' | 'in_progress' | 'completed' | 'cancelled';
    priority: 'routine' | 'urgent' | 'stat';
    clinical_info?: string;
    tests: LabTest[];
    created_at: string;
    patient_name?: string; // Often joined from backend
    ordering_provider_name?: string;
}

export interface CreateLabOrderData {
    patient_id: string;
    encounter_id?: string;
    clinical_info?: string;
    test_ids: string[];
    priority?: 'routine' | 'urgent' | 'stat';
}

export interface LabResultValue {
    parameter: string;
    value: string | number;
    unit?: string;
    flag?: 'high' | 'low' | 'normal' | 'critical';
}

export async function getLabOrders(params?: { patient_id?: string; status?: string }) {
    const response = await api.get('/lab/orders', { params });
    return response.data as LabOrder[];
}

export async function createLabOrder(data: CreateLabOrderData) {
    const response = await api.post('/lab/orders', data);
    return response.data;
}

export async function getLabResults(orderId: string) {
    const response = await api.get(`/lab/orders/${orderId}/results`);
    return response.data;
}

export async function submitLabResults(orderId: string, results: LabResultValue[]) {
    const response = await api.post(`/lab/orders/${orderId}/results`, results);
    return response.data;
}

export async function getTestCatalog() {
    const response = await api.get('/lab/catalog');
    return response.data as LabTest[];
}
