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

export interface Payment {
    id: string;
    invoice_id: string;
    invoice_number?: string;
    patient_name?: string;
    amount: number;
    method: string;
    transaction_ref?: string;
    recorded_at: string;
}

export interface InsuranceClaim {
    id: string;
    claim_number: string;
    patient_id: string;
    patient_name?: string;
    insurance_provider: string;
    policy_number: string;
    claim_type: string;
    status: string;
    amount_claimed: number;
    amount_approved?: number;
    amount_paid?: number;
    service_date: string;
    submitted_at?: string;
}

export async function getPayments(params?: { patient_id?: string }) {
    const response = await api.get('/invoices/payments', { params });
    return response.data as Payment[];
}

export async function getClaims(params?: { patient_id?: string; status?: string }) {
    const response = await api.get('/claims/', { params });
    return response.data as InsuranceClaim[];
}
