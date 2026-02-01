import { useState, useCallback, useEffect } from "react"
import api from "@/lib/api"

export interface GlobalStats {
    total_tenants: number
    active_tenants: number
    suspended_tenants: number
}

export function useGlobalStats() {
    const [stats, setStats] = useState<GlobalStats | null>(null)
    const [isLoading, setIsLoading] = useState(false)

    const fetchStats = useCallback(async () => {
        setIsLoading(true)
        try {
            const response = await api.get<GlobalStats>("/tenants/stats/global")
            setStats(response.data)
        } catch (error) {
            console.error(error)
            // Optional: fail silently for stats or show a small toast
            // toast.error("Failed to load dashboard stats") 
        } finally {
            setIsLoading(false)
        }
    }, [])

    // Auto-fetch on mount
    useEffect(() => {
        fetchStats()
    }, [fetchStats])

    return {
        stats,
        isLoading,
        refetch: fetchStats
    }
}
