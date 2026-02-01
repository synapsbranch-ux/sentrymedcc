import { AppSidebar } from "@/components/app-sidebar"
import {
    Breadcrumb,
    BreadcrumbItem,
    BreadcrumbList,
    BreadcrumbPage,
} from "@/components/ui/breadcrumb"
import { Separator } from "@/components/ui/separator"
import {
    SidebarInset,
    SidebarProvider,
    SidebarTrigger,
} from "@/components/ui/sidebar"
import { Outlet, useLocation } from "react-router-dom"

export default function DashboardLayout() {
    const location = useLocation()
    const isTenantsPage = location.pathname.includes('/tenants')

    return (
        <SidebarProvider>
            <AppSidebar />
            <SidebarInset>
                <header className="flex h-16 shrink-0 items-center justify-between border-b px-4">
                    <div className="flex items-center gap-2">
                        <SidebarTrigger className="-ml-1" />
                        <Separator orientation="vertical" className="mr-2 h-4" />
                        <Breadcrumb>
                            <BreadcrumbList>
                                <BreadcrumbItem>
                                    <BreadcrumbPage>
                                        {isTenantsPage ? "Tenants" : "Overview"}
                                    </BreadcrumbPage>
                                </BreadcrumbItem>
                            </BreadcrumbList>
                        </Breadcrumb>
                    </div>

                    {/* Top Bar Title Request */}
                    <div className="flex items-center gap-2 font-semibold">
                        <img src="/sentrymedlogo.png" alt="Logo" className="h-8 w-8" />
                        <div className="flex flex-col">
                            <span className="text-sm leading-none">SentryMed</span>
                            <span className="text-xs text-muted-foreground leading-none">SaaS Admin</span>
                        </div>
                    </div>
                </header>

                {/* Content Area */}
                <Outlet />

            </SidebarInset>
        </SidebarProvider>
    )
}
