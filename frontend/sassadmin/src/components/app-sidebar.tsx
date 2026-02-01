import * as React from "react"
import {
  LayoutDashboardIcon,
  UsersIcon,
} from "lucide-react"

import { NavMain } from "@/components/nav-main"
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
import { useAuth } from "@/contexts/auth-context"

const navMain = [
  {
    title: "Overview",
    url: "/dashboard",
    icon: LayoutDashboardIcon,
    isActive: true,
  },
  {
    title: "Tenants",
    url: "/dashboard/tenants",
    icon: UsersIcon,
  },
]

export function AppSidebar({ ...props }: React.ComponentProps<typeof Sidebar>) {
  const { user } = useAuth()

  // Fallback if user is loading or null (though ProtectedRoute handles this)
  const userData = user ? {
    name: user.email.split('@')[0],
    email: user.email,
    avatar: `https://ui-avatars.com/api/?name=${encodeURIComponent(user.email)}&background=random`,
  } : {
    name: "Loading...",
    email: "",
    avatar: "",
  }

  return (
    <Sidebar collapsible="icon" {...props}>
      <SidebarHeader>
        {/* Logo moved to topbar */}
      </SidebarHeader>
      <SidebarContent>
        <NavMain items={navMain} />
      </SidebarContent>
      <SidebarFooter>
        <NavUser user={userData} />
      </SidebarFooter>
    </Sidebar>
  )
}
