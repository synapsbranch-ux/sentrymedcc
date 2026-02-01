import { createContext, useContext, useState, useEffect } from 'react';
import type { ReactNode } from 'react';
import { getTenantManifest } from '@/lib/auth';
import type { TenantManifest } from '@/lib/auth';

interface BrandingContextType {
    branding: TenantManifest['branding'] | null;
    tenantSlug: string | null;
    setTenantSlug: (slug: string) => void;
    isLoading: boolean;
}

const BrandingContext = createContext<BrandingContextType | undefined>(undefined);

export function BrandingProvider({ children }: { children: ReactNode }) {
    const [branding, setBranding] = useState<TenantManifest['branding'] | null>(null);
    const [tenantSlug, setTenantSlug] = useState<string | null>(
        localStorage.getItem('sentrymed_tenant_slug')
    );
    const [isLoading, setIsLoading] = useState(true);

    useEffect(() => {
        if (tenantSlug) {
            localStorage.setItem('sentrymed_tenant_slug', tenantSlug);
            getTenantManifest(tenantSlug)
                .then((manifest) => {
                    setBranding(manifest.branding);
                    // Inject CSS variable for primary color if provided
                    if (manifest.branding?.primary_color) {
                        const root = document.documentElement;
                        root.style.setProperty('--primary', manifest.branding.primary_color);

                        // Also inject a slightly lighter variant for hover states if possible
                        // For now we just stick to the main color
                    }
                })
                .catch(() => setBranding(null))
                .finally(() => setIsLoading(false));
        }
        // eslint-disable-next-line react-hooks/set-state-in-effect
    }, [tenantSlug]);

    return (
        <BrandingContext.Provider value={{ branding, tenantSlug, setTenantSlug, isLoading }}>
            {children}
        </BrandingContext.Provider>
    );
}

// eslint-disable-next-line react-refresh/only-export-components
export function useBranding() {
    const context = useContext(BrandingContext);
    if (!context) throw new Error('useBranding must be used within BrandingProvider');
    return context;
}
