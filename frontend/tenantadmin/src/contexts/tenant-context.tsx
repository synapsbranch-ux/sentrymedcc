import { createContext, useContext, useEffect, useState } from "react"
import type { ReactNode } from "react"
import { useLocation } from "react-router-dom"
import api from "@/lib/api"

interface TenantBranding {
    logo_url: string
    primary_color: string
    login_bg_url?: string
}

interface TenantContextType {
    slug: string
    branding: TenantBranding | null
    isLoading: boolean
    error: string | null
}

const TenantContext = createContext<TenantContextType | undefined>(undefined)

export function TenantProvider({ children }: { children: ReactNode }) {
    const location = useLocation()
    // Extract slug from first path segment
    const slug = location.pathname.split('/')[1]

    const [branding, setBranding] = useState<TenantBranding | null>(null)
    const [isLoading, setIsLoading] = useState(false)
    const [error, setError] = useState<string | null>(null)

    useEffect(() => {
        // Skip if root or known non-tenant paths (thought we expect /:slug/...)
        if (!slug || slug === "") return

        const fetchManifest = async () => {
            setIsLoading(true)
            setError(null)
            try {
                // We use the full URL to ensure we hit the right endpoint
                // But api instance already has base URL
                const response = await api.get(`/auth/manifest/${slug}`)
                setBranding(response.data.branding)

                // Apply primary color to document root for global usage if needed
                if (response.data.branding.primary_color) {
                    document.documentElement.style.setProperty('--primary', response.data.branding.primary_color)
                }


                if (response.data.branding.logo_url) {
                    const link = document.getElementById("dynamic-favicon") as HTMLLinkElement || document.querySelector("link[rel*='icon']");
                    if (link) {
                        link.href = response.data.branding.logo_url;
                    }
                }
            } catch (err: any) {
                console.error("Failed to load tenant manifest", err)
                setError("Tenant not found or invalid configuration")
                // Fallback or redirect could happen here
            } finally {
                setIsLoading(false)
            }
        }

        fetchManifest()
    }, [slug])

    return (
        <TenantContext.Provider value={{ slug, branding, isLoading, error }}>
            {children}
        </TenantContext.Provider>
    )
}

export function useTenant() {
    const context = useContext(TenantContext)
    if (context === undefined) {
        throw new Error("useTenant must be used within a TenantProvider")
    }
    return context
}
