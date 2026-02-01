import { useAuth } from '@/contexts/AuthContext';

export function usePermission(requiredPermission: string): boolean {
    const { user } = useAuth();
    if (!user) return false;
    return user.permissions.includes(requiredPermission) || user.permissions.includes('*');
}

export function useHasAnyPermission(permissions: string[]): boolean {
    const { user } = useAuth();
    if (!user) return false;
    return permissions.some(p => user.permissions.includes(p) || user.permissions.includes('*'));
}

export function useHasAllPermissions(permissions: string[]): boolean {
    const { user } = useAuth();
    if (!user) return false;
    if (user.permissions.includes('*')) return true;
    return permissions.every(p => user.permissions.includes(p));
}
