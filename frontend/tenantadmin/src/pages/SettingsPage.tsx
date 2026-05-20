import { useState, useEffect } from "react"
import { AppSidebar } from "@/components/app-sidebar"
import { SiteHeader } from "@/components/site-header"
import { SidebarInset, SidebarProvider } from "@/components/ui/sidebar"
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Button } from "@/components/ui/button"
import { Switch } from "@/components/ui/switch"
import { Separator } from "@/components/ui/separator"
import { Badge } from "@/components/ui/badge"
import { toast } from "sonner"
import { Settings, Palette, Layers, Building2, Save, Loader2 } from "lucide-react"
import api from "@/lib/api"

interface TenantSettings {
    id: string
    name: string
    slug: string
    status: string
    settings: {
        branding?: {
            logo_url?: string
            primary_color?: string
            login_bg_url?: string
        }
        modules?: {
            lab?: boolean
            pharmacy?: boolean
            billing?: boolean
            appointments?: boolean
        }
    }
    subscription_id?: string
}

export default function SettingsPage() {
    const [tenant, setTenant] = useState<TenantSettings | null>(null)
    const [isLoading, setIsLoading] = useState(true)
    const [isSaving, setIsSaving] = useState(false)

    // Branding fields
    const [primaryColor, setPrimaryColor] = useState("#6366f1")
    const [logoUrl, setLogoUrl] = useState("")
    const [loginBgUrl, setLoginBgUrl] = useState("")

    // Module toggles
    const [modules, setModules] = useState({
        lab: true,
        pharmacy: true,
        billing: true,
        appointments: true,
    })

    useEffect(() => {
        const fetchSettings = async () => {
            try {
                const res = await api.get("/tenants/me")
                const t = res.data as TenantSettings
                setTenant(t)
                const branding = t.settings?.branding || {}
                const mods = t.settings?.modules || {}
                setPrimaryColor(branding.primary_color || "#6366f1")
                setLogoUrl(branding.logo_url || "")
                setLoginBgUrl(branding.login_bg_url || "")
                setModules({
                    lab: mods.lab ?? true,
                    pharmacy: mods.pharmacy ?? true,
                    billing: mods.billing ?? true,
                    appointments: mods.appointments ?? true,
                })
            } catch {
                toast.error("Impossible de charger les paramètres.")
            } finally {
                setIsLoading(false)
            }
        }
        fetchSettings()
    }, [])

    const handleSave = async () => {
        if (!tenant) return
        setIsSaving(true)
        try {
            await api.put("/tenants/me/settings", {
                settings: {
                    branding: {
                        primary_color: primaryColor,
                        logo_url: logoUrl || null,
                        login_bg_url: loginBgUrl || null,
                    },
                    modules,
                },
            })
            toast.success("Paramètres sauvegardés avec succès.")
        } catch {
            toast.error("Échec de la sauvegarde.")
        } finally {
            setIsSaving(false)
        }
    }

    return (
        <SidebarProvider>
            <AppSidebar />
            <SidebarInset>
                <SiteHeader />
                <div className="flex flex-1 flex-col gap-6 p-4 lg:p-6 max-w-3xl">
                    <div className="flex flex-col gap-1">
                        <h1 className="text-2xl font-bold tracking-tight flex items-center gap-2">
                            <Settings className="h-5 w-5 text-primary" />
                            Paramètres de l'établissement
                        </h1>
                        <p className="text-muted-foreground">
                            Configurez l'identité visuelle et les modules actifs de votre hôpital.
                        </p>
                    </div>

                    {isLoading ? (
                        <div className="flex items-center justify-center py-16">
                            <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
                        </div>
                    ) : (
                        <>
                            {/* Hospital Info */}
                            {tenant && (
                                <Card>
                                    <CardHeader>
                                        <CardTitle className="flex items-center gap-2">
                                            <Building2 className="h-4 w-4" />
                                            Informations de l'établissement
                                        </CardTitle>
                                    </CardHeader>
                                    <CardContent className="space-y-3">
                                        <div className="grid grid-cols-2 gap-4 text-sm">
                                            <div>
                                                <p className="text-xs text-muted-foreground uppercase tracking-wider mb-1">Nom</p>
                                                <p className="font-semibold">{tenant.name}</p>
                                            </div>
                                            <div>
                                                <p className="text-xs text-muted-foreground uppercase tracking-wider mb-1">Slug</p>
                                                <p className="font-mono text-sm">{tenant.slug}</p>
                                            </div>
                                            <div>
                                                <p className="text-xs text-muted-foreground uppercase tracking-wider mb-1">Statut</p>
                                                <Badge
                                                    variant="outline"
                                                    className={tenant.status === "active"
                                                        ? "bg-green-100 text-green-800 border-green-200"
                                                        : "bg-red-100 text-red-800 border-red-200"}
                                                >
                                                    {tenant.status === "active" ? "Actif" : "Suspendu"}
                                                </Badge>
                                            </div>
                                            <div>
                                                <p className="text-xs text-muted-foreground uppercase tracking-wider mb-1">Plan</p>
                                                <Badge variant="secondary">{tenant.subscription_id || "Gratuit"}</Badge>
                                            </div>
                                        </div>
                                    </CardContent>
                                </Card>
                            )}

                            {/* Branding */}
                            <Card>
                                <CardHeader>
                                    <CardTitle className="flex items-center gap-2">
                                        <Palette className="h-4 w-4" />
                                        Identité Visuelle (Branding)
                                    </CardTitle>
                                    <CardDescription>
                                        Personnalisez l'apparence de votre portail pour le personnel.
                                    </CardDescription>
                                </CardHeader>
                                <CardContent className="space-y-4">
                                    <div className="space-y-2">
                                        <Label htmlFor="primary-color">Couleur Principale</Label>
                                        <div className="flex items-center gap-3">
                                            <input
                                                id="primary-color"
                                                type="color"
                                                value={primaryColor}
                                                onChange={(e) => setPrimaryColor(e.target.value)}
                                                className="h-10 w-16 cursor-pointer rounded-md border border-input p-1"
                                            />
                                            <Input
                                                value={primaryColor}
                                                onChange={(e) => setPrimaryColor(e.target.value)}
                                                placeholder="#6366f1"
                                                className="w-40 font-mono"
                                            />
                                        </div>
                                    </div>
                                    <div className="space-y-2">
                                        <Label htmlFor="logo-url">URL du Logo</Label>
                                        <Input
                                            id="logo-url"
                                            value={logoUrl}
                                            onChange={(e) => setLogoUrl(e.target.value)}
                                            placeholder="https://example.com/logo.png"
                                        />
                                    </div>
                                    <div className="space-y-2">
                                        <Label htmlFor="login-bg">URL de l'arrière-plan Login</Label>
                                        <Input
                                            id="login-bg"
                                            value={loginBgUrl}
                                            onChange={(e) => setLoginBgUrl(e.target.value)}
                                            placeholder="https://example.com/bg.jpg"
                                        />
                                    </div>
                                </CardContent>
                            </Card>

                            {/* Module Toggles */}
                            <Card>
                                <CardHeader>
                                    <CardTitle className="flex items-center gap-2">
                                        <Layers className="h-4 w-4" />
                                        Modules Actifs
                                    </CardTitle>
                                    <CardDescription>
                                        Activez ou désactivez les modules selon votre abonnement.
                                    </CardDescription>
                                </CardHeader>
                                <CardContent className="space-y-4">
                                    {[
                                        { key: "appointments", label: "Agenda & Rendez-vous", desc: "Gestion des plannings et check-in." },
                                        { key: "lab", label: "Laboratoire", desc: "Ordres d'analyses et résultats." },
                                        { key: "pharmacy", label: "Pharmacie & Inventaire", desc: "Stock, dispensation, POS." },
                                        { key: "billing", label: "Facturation & Assurances", desc: "Factures, paiements, réclamations." },
                                    ].map(({ key, label, desc }) => (
                                        <div key={key} className="flex items-center justify-between">
                                            <div>
                                                <p className="font-medium text-sm">{label}</p>
                                                <p className="text-xs text-muted-foreground">{desc}</p>
                                            </div>
                                            <Switch
                                                checked={modules[key as keyof typeof modules]}
                                                onCheckedChange={(v) =>
                                                    setModules((prev) => ({ ...prev, [key]: v }))
                                                }
                                            />
                                        </div>
                                    ))}
                                </CardContent>
                            </Card>

                            <Separator />

                            <div className="flex justify-end">
                                <Button
                                    onClick={handleSave}
                                    disabled={isSaving}
                                    className="gap-2"
                                >
                                    {isSaving ? (
                                        <Loader2 className="h-4 w-4 animate-spin" />
                                    ) : (
                                        <Save className="h-4 w-4" />
                                    )}
                                    Sauvegarder les paramètres
                                </Button>
                            </div>
                        </>
                    )}
                </div>
            </SidebarInset>
        </SidebarProvider>
    )
}
