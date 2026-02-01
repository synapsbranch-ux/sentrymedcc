import axios from 'axios';

const API_BASE_URL = import.meta.env.VITE_API_URL || 'http://localhost:8000/api/v1';

export const api = axios.create({
    baseURL: API_BASE_URL,
    headers: { 'Content-Type': 'application/json' },
});

// REQUEST INTERCEPTOR: Add auth headers
api.interceptors.request.use((config) => {
    // CRITICAL: Use id_token NOT access_token (Bug #2 in auth-debugging-report.md)
    const token = localStorage.getItem('sentrymed_id_token');
    const tenantSlug = localStorage.getItem('sentrymed_tenant_slug');

    if (token) {
        config.headers.Authorization = `Bearer ${token}`;
    }
    if (tenantSlug) {
        config.headers['X-Tenant-Slug'] = tenantSlug;
    }
    return config;
});

// RESPONSE INTERCEPTOR: Handle errors globally
api.interceptors.response.use(
    (response) => response,
    async (error) => {
        if (error.response?.status === 401) {
            // Token expired - try refresh
            const refreshed = await attemptTokenRefresh();
            if (!refreshed) {
                localStorage.clear();
                const slug = localStorage.getItem('sentrymed_tenant_slug') || '';
                window.location.href = `/${slug}/login`;
            }
        }
        return Promise.reject(error);
    }
);

async function attemptTokenRefresh(): Promise<boolean> {
    const refreshToken = localStorage.getItem('sentrymed_refresh_token');
    if (!refreshToken) return false;
    try {
        const response = await axios.post(`${API_BASE_URL}/auth/refresh`, { refresh_token: refreshToken });
        localStorage.setItem('sentrymed_id_token', response.data.id_token);
        localStorage.setItem('sentrymed_access_token', response.data.access_token);
        return true;
    } catch {
        return false;
    }
}

export default api;
