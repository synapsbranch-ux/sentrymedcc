import { useNavigate, useLocation, useParams } from "react-router-dom";
import { useAuth } from "@/contexts/AuthContext";
import { useBranding } from "@/contexts/BrandingContext";
import {
    Sidebar,
    SidebarContent,
    SidebarFooter,
    SidebarHeader,
    SidebarMenu,
    SidebarMenuButton,
    SidebarMenuItem,
    SidebarGroup,
    SidebarGroupLabel,
    SidebarGroupContent,
} from "@/components/ui/sidebar";
import {
    LayoutDashboard,
    Users,
    Calendar,
    Stethoscope,
    Pill,
    Microscope,
    Receipt,
    Package,
    Sparkles,
    LogOut,
    ChevronDown,
} from "lucide-react";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import {
    DropdownMenu,
    DropdownMenuContent,
    DropdownMenuItem,
    DropdownMenuLabel,
    DropdownMenuSeparator,
    DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";

const MENU_ITEMS = [
    { permission: "dashboard:access", label: "Dashboard", path: "/dashboard", icon: LayoutDashboard },
    { permission: "patients:list", label: "Patient Directory", path: "/patients", icon: Users },
    { permission: "appointments:list", label: "Agenda", path: "/appointments", icon: Calendar },
    { permission: "encounters:view", label: "Encounters", path: "/encounters", icon: Stethoscope },
    { permission: "prescriptions:view", label: "Prescriptions", path: "/prescriptions", icon: Pill },
    { permission: "pharmacy:dispense", label: "Pharmacy Queue", path: "/pharmacy", icon: Package },
    { permission: "lab:orders:view", label: "Laboratory", path: "/lab", icon: Microscope },
    { permission: "billing:invoices:list", label: "Billing", path: "/billing", icon: Receipt },
    { permission: "ai:access", label: "AI Assistant", path: "/ai", icon: Sparkles },
];

export function AppSidebar() {
    const { user, logout } = useAuth();
    const { branding, tenantSlug } = useBranding();
    const navigate = useNavigate();
    const location = useLocation();
    const { slug } = useParams<{ slug: string }>();

    // Helper for permission check
    const checkPermission = (perm: string) => {
        if (!user) return false;
        return user.permissions.includes(perm) || user.permissions.includes('*');
    };

    const handleLogout = async () => {
        await logout();
        navigate(`/${slug}/login`);
    };

    return (
        <Sidebar collapsible="icon" className="border-r border-primary/10">
            <SidebarHeader className="border-b border-primary/5 p-4">
                <div className="flex items-center gap-2 px-1">
                    <div className="bg-primary/10 p-2 rounded-lg">
                        {branding?.logo_url ? (
                            <img src={branding.logo_url} alt="Logo" className="w-6 h-6 object-contain" />
                        ) : (
                            <Stethoscope className="w-6 h-6 text-primary" />
                        )}
                    </div>
                    <div className="flex flex-col">
                        <span className="font-bold text-lg leading-tight tracking-tight">
                            {tenantSlug ? tenantSlug.charAt(0).toUpperCase() + tenantSlug.slice(1) : "SentryMed"}
                        </span>
                        <span className="text-[10px] uppercase tracking-widest text-muted-foreground font-semibold">Staff Portal</span>
                    </div>
                </div>
            </SidebarHeader>

            <SidebarContent>
                <SidebarGroup>
                    <SidebarGroupLabel className="px-4 py-2 text-[10px] uppercase font-bold tracking-widest text-muted-foreground">Main Navigation</SidebarGroupLabel>
                    <SidebarGroupContent>
                        <SidebarMenu>
                            {MENU_ITEMS.map((item) => {
                                if (!checkPermission(item.permission)) return null;

                                const fullPath = `/${slug}${item.path}`;
                                const isActive = location.pathname.startsWith(fullPath);

                                return (
                                    <SidebarMenuItem key={item.path}>
                                        <SidebarMenuButton
                                            isActive={isActive}
                                            onClick={() => navigate(fullPath)}
                                            tooltip={item.label}
                                            className={isActive ? "bg-primary/5 text-primary font-medium" : "hover:bg-primary/5"}
                                        >
                                            <item.icon className={isActive ? "text-primary" : "text-muted-foreground"} />
                                            <span>{item.label}</span>
                                        </SidebarMenuButton>
                                    </SidebarMenuItem>
                                );
                            })}
                        </SidebarMenu>
                    </SidebarGroupContent>
                </SidebarGroup>
            </SidebarContent>

            <SidebarFooter className="border-t border-primary/5 p-4">
                <DropdownMenu>
                    <DropdownMenuTrigger asChild>
                        <SidebarMenuButton size="lg" className="hover:bg-primary/5 hover:text-primary transition-colors">
                            <Avatar className="h-8 w-8 rounded-lg border border-primary/10">
                                <AvatarFallback className="bg-primary/10 text-primary font-bold">
                                    {user?.first_name?.charAt(0)}{user?.last_name?.charAt(0)}
                                </AvatarFallback>
                            </Avatar>
                            <div className="flex flex-col items-start gap-1 ml-2 overflow-hidden">
                                <span className="text-sm font-semibold truncate leading-none">
                                    {user?.first_name} {user?.last_name}
                                </span>
                                <span className="text-[10px] text-muted-foreground truncate uppercase tracking-tighter">
                                    {user?.role?.name}
                                </span>
                            </div>
                            <ChevronDown className="ml-auto h-4 w-4 opacity-50" />
                        </SidebarMenuButton>
                    </DropdownMenuTrigger>
                    <DropdownMenuContent className="w-56 mb-2" align="start">
                        <DropdownMenuLabel>Mon Compte</DropdownMenuLabel>
                        <DropdownMenuSeparator />
                        <DropdownMenuItem onClick={() => navigate(`/${slug}/profile`)}>Profil & Paramètres</DropdownMenuItem>
                        <DropdownMenuItem onClick={handleLogout} className="text-destructive focus:text-destructive">
                            <LogOut className="mr-2 h-4 w-4" />
                            Déconnexion
                        </DropdownMenuItem>
                    </DropdownMenuContent>
                </DropdownMenu>
            </SidebarFooter>
        </Sidebar>
    );
}
