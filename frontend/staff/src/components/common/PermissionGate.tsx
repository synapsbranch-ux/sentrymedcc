import { usePermission } from '@/hooks/usePermission';
import type { ReactNode } from 'react';

interface PermissionGateProps {
    permission: string;
    children: ReactNode;
    fallback?: ReactNode;
}

export function PermissionGate({ permission, children, fallback = null }: PermissionGateProps) {
    const hasPermission = usePermission(permission);
    return hasPermission ? <>{children}</> : <>{fallback}</>;
}
