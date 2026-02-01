import api from '@/lib/api';

export interface InventoryItem {
    id: string;
    name: string;
    sku: string;
    category: string;
    stock_level_total: number;
    min_stock_level: number;
    unit_price_cents: number;
    location?: string;
}

export interface StockUpdateData {
    quantity: number;
    reason: string;
    type: 'adjustment' | 'restock' | 'damaged' | 'expired';
}

export interface StockMovement {
    id: string;
    product_id: string;
    quantity_change: number;
    reason: string;
    created_at: string;
    user_name: string;
}

export async function getInventory(params?: { search?: string; category?: string }) {
    const response = await api.get('/inventory/products', { params });
    // Assuming backend returns a list directly or a paginated object. 
    // If paginated, typing should reflect that. For now assuming list based on usage.
    return response.data as InventoryItem[];
}

export async function updateStock(productId: string, data: StockUpdateData) {
    const response = await api.post(`/inventory/products/${productId}/stock`, data);
    return response.data;
}

export async function getStockMovements(productId: string) {
    const response = await api.get(`/inventory/products/${productId}/movements`);
    return response.data as StockMovement[];
}

// Helper to get single product if needed (used in dispense workflow)
export async function getProduct(productId: string) {
    const response = await api.get(`/inventory/products/${productId}`);
    return response.data as InventoryItem;
}
