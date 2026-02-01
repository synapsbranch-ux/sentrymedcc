import api from './api';

export interface LoginResponse {
    access_token: string;
    id_token: string;
    refresh_token: string;
    token_type: string;
    expires_in: number;
}

export interface UserProfile {
    id: string;
    email: string;
    first_name: string;
    last_name: string;
    role: { code: string; name: string };
    permissions: string[];
    tenant_id: string;
}

export interface TenantManifest {
    branding: {
        logo_url: string | null;
        primary_color: string;
        login_bg_url: string | null;
    };
    modules: Record<string, boolean>;
}

// POST /auth/login
export async function login(email: string, password: string): Promise<LoginResponse> {
    const response = await api.post('/auth/login', { email, password });
    return response.data;
}

// POST /auth/refresh
export async function refreshToken(refresh_token: string): Promise<LoginResponse> {
    const response = await api.post('/auth/refresh', { refresh_token });
    return response.data;
}

// POST /auth/logout
export async function logout(): Promise<void> {
    await api.post('/auth/logout');
}

// GET /auth/me
export async function getMe(): Promise<UserProfile> {
    const response = await api.get('/auth/me');
    return response.data;
}

// GET /auth/manifest/{slug} (PUBLIC - no auth required)
export async function getTenantManifest(slug: string): Promise<TenantManifest> {
    const response = await api.get(`/auth/manifest/${slug}`);
    return response.data;
}

// POST /auth/force-change-password
export async function forceChangePassword(session: string, username: string, newPassword: string): Promise<LoginResponse> {
    const response = await api.post('/auth/force-change-password', {
        session,
        username,
        new_password: newPassword,
    });
    return response.data;
}
