import {
    MoreHorizontal,
    Plus,
    Search,
    ShieldAlert,
    RefreshCw,
    KeyRound,
} from "lucide-react"

import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import {
    Card,
    CardContent,
    CardDescription,
    CardHeader,
    CardTitle,
} from "@/components/ui/card"
import {
    DropdownMenu,
    DropdownMenuContent,
    DropdownMenuItem,
    DropdownMenuLabel,
    DropdownMenuSeparator,
    DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import { Input } from "@/components/ui/input"
import {
    Table,
    TableBody,
    TableCell,
    TableHead,
    TableHeader,
    TableRow,
} from "@/components/ui/table"
import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogFooter,
    DialogHeader,
    DialogTitle,
    DialogTrigger,
} from "@/components/ui/dialog"
import { Label } from "@/components/ui/label"
import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from "@/components/ui/select"
// import { toast } from "sonner" // Assume sonner is available or we'll use a placeholder


import { useTenants } from "@/hooks/useTenants"
import { Loader2 } from "lucide-react"
import { useState, useEffect } from "react"
import { toast } from "sonner"
import { Calendar } from "lucide-react"

const formatDate = (dateString?: string | null) => {
    if (!dateString) return "N/A"
    return new Date(dateString).toLocaleDateString()
}

export function TenantsTable() {
    const {
        tenants,
        isLoading,
        fetchTenants,
        createTenant,
        toggleStatus,
        resetAdminPassword,
        updateSubscription,
        updateTenant,
        uploadLogo
    } = useTenants()

    const [searchTerm, setSearchTerm] = useState("")
    const [isDialogOpen, setIsDialogOpen] = useState(false)
    const [isCreating, setIsCreating] = useState(false)

    // Edit Dialog State
    const [isEditOpen, setIsEditOpen] = useState(false)
    const [isEditing, setIsEditing] = useState(false)
    const [editData, setEditData] = useState<{
        id: string
        name: string
        slug: string
        admin_email: string
        subscription_end_date: string
        logo_url?: string
    }>({ id: "", name: "", slug: "", admin_email: "", subscription_end_date: "" })

    // Subscription Dialog State
    const [isSubDialogOpen, setIsSubDialogOpen] = useState(false)
    const [selectedTenantId, setSelectedTenantId] = useState<string | null>(null)
    const [selectedPlan, setSelectedPlan] = useState<string>("monthly")
    const [isUpdatingSub, setIsUpdatingSub] = useState(false)

    // Form State
    const [newTenant, setNewTenant] = useState({
        name: "",
        slug: "",
        admin_email: "",
        admin_name: "Admin", // Default
        admin_password: "",
        plan_id: "tier_free"
    })
    const [logoFile, setLogoFile] = useState<File | null>(null)
    const [editLogoFile, setEditLogoFile] = useState<File | null>(null)

    useEffect(() => {
        fetchTenants()
    }, [fetchTenants])

    const filteredTenants = tenants.filter((tenant) =>
        tenant.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
        tenant.slug.toLowerCase().includes(searchTerm.toLowerCase())
    )

    const handleCreate = async () => {
        if (!newTenant.name || !newTenant.slug || !newTenant.admin_email || !newTenant.admin_password) {
            toast.error("Please fill in all required fields")
            return
        }

        setIsCreating(true)
        try {
            const newTenantData = await createTenant(newTenant)
            if (logoFile) {
                await uploadLogo(newTenantData.id, logoFile)
            }
            setIsDialogOpen(false)
            setNewTenant({
                name: "",
                slug: "",
                admin_email: "",
                admin_name: "Admin",
                admin_password: "",
                plan_id: "free_tier"
            })
            setLogoFile(null)
        } catch (error) {
            // Toast handled in hook
        } finally {
            setIsCreating(false)
        }
    }

    const handleCopyPassword = async (email: string, id: string) => {
        if (confirm(`Are you sure you want to reset the admin password for ${email}?`)) {
            try {
                const res = await resetAdminPassword(id)
                navigator.clipboard.writeText(res.temporary_password)
                toast.success(`Password reset! Temporary password copied to clipboard: ${res.temporary_password}`)
            } catch (e) { }
        }
    }

    const openSubscriptionDialog = (id: string, currentPlan?: string | null) => {
        setSelectedTenantId(id)
        setSelectedPlan(currentPlan || "monthly")
        setIsSubDialogOpen(true)
    }

    const handleUpdateSubscription = async () => {
        if (!selectedTenantId) return
        setIsUpdatingSub(true)
        try {
            await updateSubscription(selectedTenantId, selectedPlan)
            setIsSubDialogOpen(false)
        } finally {
            setIsUpdatingSub(false)
        }
    }

    const openEditDialog = (tenant: any) => {
        setEditData({
            id: tenant.id,
            name: tenant.name,
            slug: tenant.slug,
            admin_email: tenant.admin_email || "",
            subscription_end_date: tenant.subscription_end_date ? tenant.subscription_end_date.split('T')[0] : "",
            logo_url: tenant.settings?.branding?.logo_url
        })
        setEditLogoFile(null)
        setIsEditOpen(true)
    }

    const handleEditTenant = async () => {
        setIsEditing(true)
        try {
            await updateTenant(editData.id, {
                name: editData.name,
                slug: editData.slug,
                admin_email: editData.admin_email,
                subscription_end_date: editData.subscription_end_date ? new Date(editData.subscription_end_date).toISOString() : undefined
            })
            if (editLogoFile) {
                await uploadLogo(editData.id, editLogoFile)
            }
            setIsEditOpen(false)
        } catch (e) {
        } finally {
            setIsEditing(false)
        }
    }

    return (
        <Card className="w-full">
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-4">
                <div>
                    <CardTitle>Tenants Management</CardTitle>
                    <CardDescription>
                        Manage your SaaS tenants, subscriptions, and access.
                    </CardDescription>
                </div>
                <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
                    <DialogTrigger asChild>
                        <Button>
                            <Plus className="mr-2 h-4 w-4" /> Onboard New Tenant
                        </Button>
                    </DialogTrigger>
                    <DialogContent className="sm:max-w-[425px]">
                        <DialogHeader>
                            <DialogTitle>Onboard New Tenant</DialogTitle>
                            <DialogDescription>
                                Enter the details for the new medical institution tenant.
                            </DialogDescription>
                        </DialogHeader>
                        <div className="grid gap-4 py-4">
                            <div className="grid grid-cols-4 items-center gap-4">
                                <Label htmlFor="name" className="text-right">Name</Label>
                                <Input
                                    id="name"
                                    placeholder="North Hospital"
                                    className="col-span-3"
                                    value={newTenant.name}
                                    onChange={(e) => setNewTenant({ ...newTenant, name: e.target.value })}
                                />
                            </div>
                            <div className="grid grid-cols-4 items-center gap-4">
                                <Label htmlFor="slug" className="text-right">Slug</Label>
                                <Input
                                    id="slug"
                                    placeholder="north-hospital"
                                    className="col-span-3"
                                    value={newTenant.slug}
                                    onChange={(e) => setNewTenant({ ...newTenant, slug: e.target.value })}
                                />
                            </div>
                            <div className="grid grid-cols-4 items-center gap-4">
                                <Label htmlFor="email" className="text-right">Admin Email</Label>
                                <Input
                                    id="email"
                                    placeholder="admin@hospital.com"
                                    className="col-span-3"
                                    value={newTenant.admin_email}
                                    onChange={(e) => setNewTenant({ ...newTenant, admin_email: e.target.value })}
                                />
                            </div>
                            <div className="grid grid-cols-4 items-center gap-4">
                                <Label htmlFor="password" className="text-right">Password</Label>
                                <Input
                                    id="password"
                                    type="password"
                                    placeholder="Strong Password"
                                    className="col-span-3"
                                    value={newTenant.admin_password}
                                    onChange={(e) => setNewTenant({ ...newTenant, admin_password: e.target.value })}
                                />
                            </div>
                            <div className="grid grid-cols-4 items-center gap-4">
                                <Label htmlFor="plan" className="text-right">Plan</Label>
                                <Select
                                    value={newTenant.plan_id}
                                    onValueChange={(val) => setNewTenant({ ...newTenant, plan_id: val })}
                                >
                                    <SelectTrigger className="col-span-3">
                                        <SelectValue placeholder="Select a plan" />
                                    </SelectTrigger>
                                    <SelectContent>
                                        <SelectItem value="tier_free">Free Tier</SelectItem>
                                        <SelectItem value="tier_pro">Pro Tier</SelectItem>
                                        <SelectItem value="tier_enterprise">Enterprise</SelectItem>
                                    </SelectContent>
                                </Select>
                            </div>
                            <div className="grid grid-cols-4 items-center gap-4">
                                <Label htmlFor="logo" className="text-right">Logo</Label>
                                <Input
                                    id="logo"
                                    type="file"
                                    accept="image/*"
                                    className="col-span-3"
                                    onChange={(e) => setLogoFile(e.target.files?.[0] || null)}
                                />
                            </div>
                        </div>
                        <DialogFooter>
                            <Button onClick={handleCreate} disabled={isCreating}>
                                {isCreating && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                                Create Tenant
                            </Button>
                        </DialogFooter>
                    </DialogContent>
                </Dialog>

                <Dialog open={isEditOpen} onOpenChange={setIsEditOpen}>
                    <DialogContent className="sm:max-w-[425px]">
                        <DialogHeader>
                            <DialogTitle>Edit Tenant</DialogTitle>
                            <DialogDescription>Change basic details and override subscription dates.</DialogDescription>
                        </DialogHeader>
                        <div className="grid gap-4 py-4">
                            <div className="grid grid-cols-4 items-center gap-4">
                                <Label htmlFor="edit-name" className="text-right">Name</Label>
                                <Input
                                    id="edit-name"
                                    value={editData.name}
                                    onChange={(e) => setEditData({ ...editData, name: e.target.value })}
                                    className="col-span-3"
                                />
                            </div>
                            <div className="grid grid-cols-4 items-center gap-4">
                                <Label htmlFor="edit-slug" className="text-right">Slug</Label>
                                <Input
                                    id="edit-slug"
                                    value={editData.slug}
                                    onChange={(e) => setEditData({ ...editData, slug: e.target.value })}
                                    className="col-span-3"
                                />
                            </div>
                            <div className="grid grid-cols-4 items-center gap-4">
                                <Label htmlFor="edit-email" className="text-right">Admin Email</Label>
                                <Input
                                    id="edit-email"
                                    value={editData.admin_email}
                                    onChange={(e) => setEditData({ ...editData, admin_email: e.target.value })}
                                    className="col-span-3"
                                />
                            </div>
                            <div className="grid grid-cols-4 items-center gap-4">
                                <Label htmlFor="edit-date" className="text-right">Sub End Date</Label>
                                <Input
                                    id="edit-date"
                                    type="date"
                                    value={editData.subscription_end_date}
                                    onChange={(e) => setEditData({ ...editData, subscription_end_date: e.target.value })}
                                    className="col-span-3"
                                />
                            </div>
                            <div className="grid grid-cols-4 items-center gap-4">
                                <Label htmlFor="edit-logo" className="text-right">Logo</Label>
                                <div className="col-span-3 flex items-center gap-2">
                                    {(editData.logo_url || editLogoFile) && (
                                        <div className="h-8 w-8 overflow-hidden rounded border">
                                            <img
                                                src={editLogoFile ? URL.createObjectURL(editLogoFile) : editData.logo_url}
                                                alt="Logo"
                                                className="h-full w-full object-cover"
                                            />
                                        </div>
                                    )}
                                    <Input
                                        id="edit-logo"
                                        type="file"
                                        accept="image/*"
                                        onChange={(e) => setEditLogoFile(e.target.files?.[0] || null)}
                                    />
                                </div>
                            </div>
                        </div>
                        <DialogFooter>
                            <Button onClick={handleEditTenant} disabled={isEditing}>
                                {isEditing && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                                Save Changes
                            </Button>
                        </DialogFooter>
                    </DialogContent>
                </Dialog>

                <Dialog open={isSubDialogOpen} onOpenChange={setIsSubDialogOpen}>
                    <DialogContent className="sm:max-w-[425px]">
                        <DialogHeader>
                            <DialogTitle>Manage Subscription</DialogTitle>
                            <DialogDescription>
                                Update the subscription plan for this tenant. Expiration date will be auto-calculated.
                            </DialogDescription>
                        </DialogHeader>
                        <div className="grid gap-4 py-4">
                            <div className="grid grid-cols-4 items-center gap-4">
                                <Label htmlFor="sub-plan" className="text-right">New Plan</Label>
                                <Select
                                    value={selectedPlan}
                                    onValueChange={setSelectedPlan}
                                >
                                    <SelectTrigger className="col-span-3">
                                        <SelectValue placeholder="Select a plan" />
                                    </SelectTrigger>
                                    <SelectContent>
                                        <SelectItem value="monthly">Monthly (+30 Days)</SelectItem>
                                        <SelectItem value="quarterly">Quarterly (+90 Days)</SelectItem>
                                        <SelectItem value="yearly">Yearly (+365 Days)</SelectItem>
                                        <SelectItem value="ten_year">10 Year (Long Term)</SelectItem>
                                    </SelectContent>
                                </Select>
                            </div>
                        </div>
                        <DialogFooter>
                            <Button onClick={handleUpdateSubscription} disabled={isUpdatingSub}>
                                {isUpdatingSub && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                                Update Subscription
                            </Button>
                        </DialogFooter>
                    </DialogContent>
                </Dialog>
            </CardHeader>
            <CardContent>
                <div className="mb-4 flex items-center gap-2">
                    <div className="relative flex-1">
                        <Search className="absolute left-2 top-2.5 h-4 w-4 text-muted-foreground" />
                        <Input
                            placeholder="Search by name or slug..."
                            className="pl-8"
                            value={searchTerm}
                            onChange={(e) => setSearchTerm(e.target.value)}
                        />
                    </div>
                </div>
                <div className="rounded-md border">
                    <Table>
                        <TableHeader>
                            <TableRow>
                                <TableHead>Tenant Name</TableHead>
                                <TableHead>Slug</TableHead>
                                <TableHead>Status</TableHead>
                                <TableHead>Subscription</TableHead>
                                <TableHead className="text-right">Actions</TableHead>
                            </TableRow>
                        </TableHeader>
                        <TableBody>
                            {isLoading ? (
                                <TableRow>
                                    <TableCell colSpan={5} className="h-24 text-center">
                                        <Loader2 className="mx-auto h-6 w-6 animate-spin text-muted-foreground" />
                                    </TableCell>
                                </TableRow>
                            ) : filteredTenants.length === 0 ? (
                                <TableRow>
                                    <TableCell colSpan={5} className="h-24 text-center text-muted-foreground">
                                        No tenants found.
                                    </TableCell>
                                </TableRow>
                            ) : (
                                filteredTenants.map((tenant) => (
                                    <TableRow key={tenant.id}>
                                        <TableCell className="font-medium">
                                            <div className="flex items-center gap-2">
                                                {tenant.settings?.branding?.logo_url ? (
                                                    <img src={tenant.settings.branding.logo_url} alt="Logo" className="h-6 w-6 rounded object-cover" />
                                                ) : (
                                                    <div className="h-6 w-6 rounded bg-muted"></div>
                                                )}
                                                {tenant.name}
                                            </div>
                                        </TableCell>
                                        <TableCell className="text-muted-foreground">{tenant.slug}</TableCell>
                                        <TableCell>
                                            <Badge variant={tenant.status === "active" ? "default" : "destructive"}>
                                                {tenant.status}
                                            </Badge>
                                        </TableCell>
                                        <TableCell>
                                            <div className="flex flex-col gap-1">
                                                <Badge variant="outline" className="w-fit">
                                                    {tenant.subscription_id || "Free"}
                                                </Badge>
                                                {tenant.subscription_end_date && (
                                                    <span className="text-xs text-muted-foreground">
                                                        Exp: {formatDate(tenant.subscription_end_date)}
                                                    </span>
                                                )}
                                            </div>
                                        </TableCell>
                                        <TableCell className="text-right">
                                            <DropdownMenu>
                                                <DropdownMenuTrigger asChild>
                                                    <Button variant="ghost" className="h-8 w-8 p-0">
                                                        <MoreHorizontal className="h-4 w-4" />
                                                    </Button>
                                                </DropdownMenuTrigger>
                                                <DropdownMenuContent align="end">
                                                    <DropdownMenuLabel>Actions</DropdownMenuLabel>
                                                    <DropdownMenuItem onClick={() => openEditDialog(tenant)}>
                                                        <MoreHorizontal className="mr-2 h-4 w-4" /> Edit Details
                                                    </DropdownMenuItem>
                                                    <DropdownMenuItem onClick={() => handleCopyPassword(tenant.name, tenant.id)}>
                                                        <KeyRound className="mr-2 h-4 w-4" /> Reset Admin Password
                                                    </DropdownMenuItem>
                                                    <DropdownMenuSeparator />
                                                    <DropdownMenuItem onClick={() => openSubscriptionDialog(tenant.id, tenant.subscription_id)}>
                                                        <RefreshCw className="mr-2 h-4 w-4" /> Manage Subscription
                                                    </DropdownMenuItem>
                                                    <DropdownMenuItem
                                                        className={tenant.status === "active" ? "text-destructive" : "text-green-600"}
                                                        onClick={() => toggleStatus(tenant.id, tenant.status === "active" ? "suspended" : "active")}
                                                    >
                                                        <ShieldAlert className="mr-2 h-4 w-4" />
                                                        {tenant.status === "active" ? "Suspend Access" : "Restore Access"}
                                                    </DropdownMenuItem>
                                                </DropdownMenuContent>
                                            </DropdownMenu>
                                        </TableCell>
                                    </TableRow>
                                ))
                            )}
                        </TableBody>
                    </Table>
                </div>
            </CardContent>
        </Card >
    )
}
