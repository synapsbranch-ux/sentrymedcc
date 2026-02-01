import api from '@/lib/api';

export interface InvoiceItem {
    id: string;
    description: string;
    quantity: number;
    unit_price: number;
    total: number;
}

export interface Invoice {
    id: string;
    invoice_number: string;
    patient_id: string;
    patient_name: string;
    total_amount: number;
    amount_paid: number;
    balance_due: number;
    status: 'pending' | 'partial' | 'paid' | 'overdue' | 'cancelled';
    date: string;
    items?: InvoiceItem[];
}

export interface PaymentData {
    amount: number;
    method: 'cash' | 'card' | 'check' | 'insurance' | 'mobile_money';
    reference_number?: string;
    notes?: string;
}

export interface BillingService {
    id: string;
    name: string;
    code: string;
    price_cents: number;
}

export async function getInvoices(params?: { patient_id?: string; status?: string }) {
    const response = await api.get('/billing/invoices', { params });
    return response.data as Invoice[];
}

export async function getInvoice(id: string) {
    const response = await api.get(`/billing/invoices/${id}`);
    return response.data as Invoice;
}

export async function recordPayment(invoiceId: string, data: PaymentData) {
    const response = await api.post(`/billing/invoices/${invoiceId}/payments`, data);
    return response.data;
}

export async function getBillingServices() {
    const response = await api.get('/billing/services');
    return response.data as BillingService[];
}
