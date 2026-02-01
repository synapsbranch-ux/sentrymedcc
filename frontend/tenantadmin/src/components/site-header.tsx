import { Separator } from "@/components/ui/separator"
import { SidebarTrigger } from "@/components/ui/sidebar"
import { useLocation } from "react-router-dom"
import { useTenant } from "@/contexts/tenant-context"

export function SiteHeader() {
  const location = useLocation()
  const { slug, branding } = useTenant()

  const getTitle = () => {
    const path = location.pathname
    if (path.includes("dashboard")) return "Dashboard Overview"
    if (path.includes("staff")) return "Staff Management"
    return "Portal"
  }

  // Format slug for display
  const tenantName = slug ? slug.split('-').map(w => w.charAt(0).toUpperCase() + w.slice(1)).join(' ') : "Hospital"

  return (
    <header className="group-has-data-[collapsible=icon]/sidebar-wrapper:h-12 flex h-12 shrink-0 items-center gap-2 border-b transition-[width,height] ease-linear">
      <div className="flex w-full items-center gap-1 px-4 lg:gap-2 lg:px-6">
        <SidebarTrigger className="-ml-1" />
        <Separator
          orientation="vertical"
          className="mx-2 data-[orientation=vertical]:h-4"
        />
        {/* Tenant Logo */}
        <div className="flex items-center gap-2">
          {branding?.logo_url ? (
            <img src={branding.logo_url} alt="Logo" className="h-7 w-auto object-contain" />
          ) : (
            <div className="h-7 w-7 rounded bg-primary/10 flex items-center justify-center">
              <span className="text-xs font-bold text-primary">{tenantName.charAt(0)}</span>
            </div>
          )}
          <span className="font-semibold text-sm hidden sm:inline">{tenantName}</span>
        </div>
        <Separator
          orientation="vertical"
          className="mx-2 data-[orientation=vertical]:h-4"
        />
        <h1 className="text-base font-bold text-foreground/90">{getTitle()}</h1>
      </div>
    </header>
  )
}
