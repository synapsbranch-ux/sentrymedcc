import { AppSidebar } from "@/components/app-sidebar"
import { SiteHeader } from "@/components/site-header"
import { SectionCards } from "@/components/section-cards"
import { SidebarInset, SidebarProvider } from "@/components/ui/sidebar"
import { dashboardService, type DashboardStats } from "@/services/dashboard-service"
import { useEffect, useState } from "react"

export default function DashboardPage() {
    const [stats, setStats] = useState<DashboardStats | null>(null)
    // const [isLoading, setIsLoading] = useState(true)

    useEffect(() => {
        const fetchStats = async () => {
            try {
                const data = await dashboardService.getStats()
                setStats(data)
            } catch (error) {
                console.error("Failed to fetch dashboard stats", error)
                // toast.error("Failed to load dashboard statistics")
            } finally {
                // setIsLoading(false)
            }
        }
        fetchStats()
    }, [])

    return (
        <SidebarProvider>
            <AppSidebar />
            <SidebarInset>
                <SiteHeader />
                <div className="flex flex-1 flex-col gap-4 p-4 lg:gap-6 lg:p-6">
                    <div className="flex flex-col gap-2">
                        <h1 className="text-2xl font-bold tracking-tight">Hospital HR Overview</h1>
                        <p className="text-muted-foreground">Monitor your staff health and active professionals.</p>
                    </div>
                    <SectionCards stats={stats} />

                </div>
            </SidebarInset>
        </SidebarProvider>
    )
}
