import { AppSidebar } from "@/components/app-sidebar"
import { SiteHeader } from "@/components/site-header"
import { StaffDataTable } from "@/components/staff-data-table"
import { SidebarInset, SidebarProvider } from "@/components/ui/sidebar"

export default function StaffPage() {
    return (
        <SidebarProvider>
            <AppSidebar />
            <SidebarInset>
                <SiteHeader />
                <div className="flex flex-1 flex-col gap-4 p-4 lg:gap-6 lg:p-6">
                    <div className="flex flex-col gap-2">
                        <h1 className="text-2xl font-bold tracking-tight">Staff Management</h1>
                        <p className="text-muted-foreground">Manage hospital personnel, roles and access permissions.</p>
                    </div>
                    <div className="px-4 lg:px-6">
                        <StaffDataTable />
                    </div>
                </div>
            </SidebarInset>
        </SidebarProvider>
    )
}
