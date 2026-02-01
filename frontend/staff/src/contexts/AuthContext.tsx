import { createContext, useContext, useState, useEffect, useCallback } from 'react';
import type { ReactNode } from 'react';
import { login as apiLogin, logout as apiLogout, getMe } from '@/lib/auth';
import type { UserProfile } from '@/lib/auth';

interface AuthContextType {
    user: UserProfile | null;
    isLoading: boolean;
    isAuthenticated: boolean;
    login: (email: string, password: string) => Promise<{ success: boolean; requiresPasswordChange?: boolean; session?: string }>;
    logout: () => Promise<void>;
    refreshUser: () => Promise<void>;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export function AuthProvider({ children }: { children: ReactNode }) {
    const [user, setUser] = useState<UserProfile | null>(null);
    const [isLoading, setIsLoading] = useState(true);

    const fetchUser = useCallback(async () => {
        const token = localStorage.getItem('sentrymed_id_token');
        if (!token) {
            setIsLoading(false);
            return;
        }
        try {
            const profile = await getMe();
            setUser(profile);
        } catch {
            localStorage.removeItem('sentrymed_id_token');
            localStorage.removeItem('sentrymed_access_token');
            localStorage.removeItem('sentrymed_refresh_token');
            setUser(null);
        } finally {
            setIsLoading(false);
        }
    }, []);

    useEffect(() => {
        fetchUser();
    }, [fetchUser]);

    const login = async (email: string, password: string) => {
        try {
            const response = await apiLogin(email, password);
            localStorage.setItem('sentrymed_id_token', response.id_token);
            localStorage.setItem('sentrymed_access_token', response.access_token);
            localStorage.setItem('sentrymed_refresh_token', response.refresh_token);
            await fetchUser();
            return { success: true };
        } catch (error: unknown) {
            const err = error as any; // Safe cast for checking properties
            if (err.response?.status === 403 && err.response?.data?.detail === 'NEW_PASSWORD_REQUIRED') {
                return {
                    success: false,
                    requiresPasswordChange: true,
                    session: err.response.headers['x-session'],
                };
            }
            throw error;
        }
    };

    const logout = async () => {
        try {
            await apiLogout();
        } finally {
            localStorage.removeItem('sentrymed_id_token');
            localStorage.removeItem('sentrymed_access_token');
            localStorage.removeItem('sentrymed_refresh_token');
            setUser(null);
        }
    };

    return (
        <AuthContext.Provider value={{ user, isLoading, isAuthenticated: !!user, login, logout, refreshUser: fetchUser }}>
            {children}
        </AuthContext.Provider>
    );
}

// eslint-disable-next-line react-refresh/only-export-components
export function useAuth() {
    const context = useContext(AuthContext);
    if (!context) throw new Error('useAuth must be used within AuthProvider');
    return context;
}
