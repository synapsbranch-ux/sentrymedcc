import * as React from "react"
import { Link, useLocation } from "react-router-dom"
import {
  LayoutDashboardIcon,
  UsersIcon,
  SettingsIcon,
} from "lucide-react"

import { NavSecondary } from "@/components/nav-secondary"
import { NavUser } from "@/components/nav-user"
import {
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarHeader,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
} from "@/components/ui/sidebar"

import { useTenant } from "@/contexts/tenant-context"
import { useAuth } from "@/contexts/auth-context"

// ... imports

export function AppSidebar({ ...props }: React.ComponentProps<typeof Sidebar>) {
  const location = useLocation()
  const { slug } = useTenant()
  const { user: authUser } = useAuth()

  const data = {
    user: {
      name: authUser?.full_name || "Hospital Admin",
      email: authUser?.email || "admin@hospital.com",
      avatar: "/avatars/admin.jpg",
    },
    navMain: [
      {
        title: "Dashboard",
        url: `/${slug}/admin/dashboard`,
        icon: LayoutDashboardIcon,
      },
      {
        title: "Staff Management",
        url: `/${slug}/admin/staff`,
        icon: UsersIcon,
      },
      {
        title: "Paramètres",
        url: `/${slug}/admin/settings`,
        icon: SettingsIcon,
      },
    ],
    navSecondary: [], // Removed placeholders
  }



  return (
    <Sidebar collapsible="icon" {...props}>
      <SidebarHeader>
        {/* Logo moved to topbar */}
      </SidebarHeader>
      <SidebarContent>
        <SidebarMenu className="px-2 pt-2">
          {data.navMain.map((item) => (
            <SidebarMenuItem key={item.title}>
              <SidebarMenuButton
                asChild
                isActive={location.pathname === item.url}
                tooltip={item.title}
              >
                <Link to={item.url}>
                  <item.icon />
                  <span>{item.title}</span>
                </Link>
              </SidebarMenuButton>
            </SidebarMenuItem>
          ))}
        </SidebarMenu>
        <NavSecondary items={data.navSecondary} className="mt-auto" />
      </SidebarContent>
      <SidebarFooter>
        <NavUser user={data.user} />
      </SidebarFooter>
    </Sidebar>
  )
}
