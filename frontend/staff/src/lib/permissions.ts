export type Role = 'DR' | 'NU' | 'RE' | 'PH' | 'LT' | 'BA' | 'TA';

export const ROLE_NAMES: Record<Role, string> = {
    DR: 'Doctor',
    NU: 'Nurse',
    RE: 'Receptionist',
    PH: 'Pharmacist',
    LT: 'Lab Technician',
    BA: 'Billing Admin',
    TA: 'Tenant Admin'
};

export const ROLE_PERMISSIONS: Record<Role, string[]> = {
    DR: ['patients', 'appointments', 'encounters', 'prescriptions', 'lab', 'ai'],
    NU: ['patients', 'appointments', 'encounters', 'lab'],
    RE: ['patients', 'appointments'],
    PH: ['prescriptions', 'pharmacy', 'pos', 'dispensing', 'inventory'],
    LT: ['lab'],
    BA: ['billing', 'invoices', 'payments'],
    TA: ['all']
};

export function hasPermission(role: Role, module: string): boolean {
    if (role === 'TA') return true;
    const permissions = ROLE_PERMISSIONS[role] || [];
    return permissions.includes(module) || permissions.includes('all');
}
