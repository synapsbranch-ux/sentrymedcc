import { Navigate, Outlet, useLocation } from "react-router-dom"
import { useAuth } from "@/contexts/auth-context"
import { Loader2 } from "lucide-react"
import { useTenant } from "@/contexts/tenant-context"

export function ProtectedRoute() {
    const { isAuthenticated, isLoading } = useAuth()
    const { slug } = useTenant()
    const location = useLocation()

    if (isLoading) {
        return (
            <div className="flex h-screen items-center justify-center">
                <Loader2 className="h-8 w-8 animate-spin text-primary" />
            </div>
        )
    }

    if (!isAuthenticated) {
        // Redirect to login preserving the current slug
        return <Navigate to={`/${slug}/login`} state={{ from: location }} replace />
    }

    return <Outlet />
}
