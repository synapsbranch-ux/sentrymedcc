import api from '@/lib/api';

export interface PharmacyQueueItem {
    id: string;
    patient_name: string;
    prescription_id: string;
    status: 'pending' | 'processing' | 'ready';
    items_count: number;
    created_at: string;
}

export interface POSCheckoutData {
    items: {
        product_id: string;
        quantity: number;
        price_cents: number;
    }[];
    payment_method: 'cash' | 'card' | 'insurance';
    patient_id?: string;
}

export interface PharmacyProduct {
    id: string;
    name: string;
    sku: string;
    price_cents: number;
    stock_level: number;
    requires_prescription: boolean;
}

export async function getPharmacyQueue() {
    const response = await api.get('/pharmacy/queue');
    return response.data as PharmacyQueueItem[];
}

export async function dispensePrescription(prescriptionId: string) {
    const response = await api.post('/inventory/pharmacy/dispense', { prescription_id: prescriptionId });
    return response.data;
}

export async function checkoutPOS(data: POSCheckoutData) {
    const response = await api.post('/pharmacy/pos/checkout', data);
    return response.data;
}

export async function searchPharmacyProducts(query: string) {
    const response = await api.get('/pharmacy/search', { params: { q: query } });
    return response.data as PharmacyProduct[];
}
