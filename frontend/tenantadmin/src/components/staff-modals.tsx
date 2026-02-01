import * as React from "react"
import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogFooter,
    DialogHeader,
    DialogTitle,
} from "@/components/ui/dialog"
import {
    Sheet,
    SheetContent,
    SheetDescription,
    SheetHeader,
    SheetTitle,
    SheetFooter,
} from "@/components/ui/sheet"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from "@/components/ui/select"
import { Checkbox } from "@/components/ui/checkbox"
import { staffService, type StaffMember, type CreateStaffInput, type UpdateStaffInput } from "@/services/staff-service"
import { roleService, type Role, AVAILABLE_PERMISSIONS } from "@/services/role-service"
import { toast } from "sonner"

export type StaffRoleDisplay = "Doctor" | "Nurse" | "Receptionist" | "Admin"

// ROLE_MAP removed in favor of dynamic fetching
// const ROLE_MAP ...

interface StaffModalProps {
    isOpen: boolean
    onClose: () => void
    onSave: (data: any) => void
    staff?: StaffMember
}

export function StaffFormModal({ isOpen, onClose, onSave, staff }: StaffModalProps) {
    const [roles, setRoles] = React.useState<Role[]>([])
    const [formData, setFormData] = React.useState({
        first_name: staff?.first_name || "",
        last_name: staff?.last_name || "",
        email: staff?.email || "",
        role: staff?.role_id || "", // Store Role ID
        password: ""
    })

    React.useEffect(() => {
        async function loadRoles() {
            try {
                const data = await roleService.listRoles()
                setRoles(data)
            } catch (e) {
                toast.error("Failed to load roles")
            }
        }
        if (isOpen) {
            loadRoles()
        }
    }, [isOpen])

    React.useEffect(() => {
        if (staff && roles.length > 0) {
            // Backend staff object might return role name string "Nurse" or object. 
            // Assuming current mock returns "Nurse". We need to find the matching role in DB.
            // Or if backend returns role_id, use that.
            // Current UserRead schema has 'role_id'.
            // Current interface StaffMember has 'role' string.
            // Let's try to match by name or code.
            const foundRole = roles.find(r => r.id === staff.role_id)

            setFormData({
                first_name: staff.first_name,
                last_name: staff.last_name,
                email: staff.email,
                role: foundRole?.id || "", // We use ID for internal state if editing
                password: ""
            })
        }
    }, [staff, roles])

    return (
        <Dialog open={isOpen} onOpenChange={onClose}>
            <DialogContent className="sm:max-w-[425px]">
                <DialogHeader>
                    <DialogTitle>{staff ? "Edit Staff Member" : "Add New Staff"}</DialogTitle>
                    <DialogDescription>
                        {staff ? "Update the details for this staff member." : "Fill in the details to register a new staff member."}
                    </DialogDescription>
                </DialogHeader>
                <div className="grid gap-4 py-4">
                    <div className="grid grid-cols-4 items-center gap-4">
                        <Label htmlFor="first_name" className="text-right">First Name</Label>
                        <Input
                            id="first_name"
                            value={formData.first_name}
                            onChange={(e) => setFormData({ ...formData, first_name: e.target.value })}
                            className="col-span-3"
                        />
                    </div>
                    <div className="grid grid-cols-4 items-center gap-4">
                        <Label htmlFor="last_name" className="text-right">Last Name</Label>
                        <Input
                            id="last_name"
                            value={formData.last_name}
                            onChange={(e) => setFormData({ ...formData, last_name: e.target.value })}
                            className="col-span-3"
                        />
                    </div>
                    <div className="grid grid-cols-4 items-center gap-4">
                        <Label htmlFor="email" className="text-right">Email</Label>
                        <Input
                            id="email"
                            type="email"
                            value={formData.email}
                            onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                            className="col-span-3"
                        />
                    </div>
                    {!staff && (
                        <div className="grid grid-cols-4 items-center gap-4">
                            <Label htmlFor="password" className="text-right">Password</Label>
                            <Input
                                id="password"
                                type="password"
                                placeholder="Min 8 chars"
                                value={formData.password}
                                onChange={(e) => setFormData({ ...formData, password: e.target.value })}
                                className="col-span-3"
                            />
                        </div>
                    )}
                    <div className="grid grid-cols-4 items-center gap-4">
                        <Label htmlFor="role" className="text-right">Role</Label>
                        <Select
                            value={formData.role}
                            onValueChange={(value) => setFormData({ ...formData, role: value })}
                        >
                            <SelectTrigger className="col-span-3">
                                <SelectValue placeholder="Select a role" />
                            </SelectTrigger>
                            <SelectContent>
                                {roles.map((role) => (
                                    <SelectItem key={role.id} value={role.id}>
                                        {role.name}
                                    </SelectItem>
                                ))}
                            </SelectContent>
                        </Select>
                    </div>
                </div>
                <DialogFooter>
                    <Button variant="outline" onClick={onClose}>Cancel</Button>
                    <Button onClick={() => {
                        // Find selected role object
                        const selectedRole = roles.find(r => r.id === formData.role)
                        if (!selectedRole && !staff) {
                            toast.error("Please select a role")
                            return
                        }

                        if (staff) {
                            // Edit Mode
                            const updatePayload: UpdateStaffInput = {
                                first_name: formData.first_name,
                                last_name: formData.last_name,
                                role_id: selectedRole?.id // Now valid UUID
                            }
                            onSave(updatePayload)
                        } else {
                            // Create Mode
                            if (formData.password.length < 8) {
                                toast.error("Password must be at least 8 characters")
                                return
                            }
                            const createPayload: CreateStaffInput = {
                                email: formData.email,
                                first_name: formData.first_name,
                                last_name: formData.last_name,
                                role_code: selectedRole?.code || "", // Send Code for create
                                password: formData.password
                            }
                            onSave(createPayload)
                        }

                        onClose()
                    }}>
                        {staff ? "Save Changes" : "Create Member"}
                    </Button>
                </DialogFooter>
            </DialogContent>
        </Dialog>
    )
}

export function PermissionsModal({ isOpen, onClose, staff }: { isOpen: boolean, onClose: () => void, staff?: StaffMember }) {
    // Generate permission checkboxes from AUTHORITATIVE backend seed list
    const permissions = AVAILABLE_PERMISSIONS.map(p => ({
        id: p,
        label: p.split(":").map(s => s.charAt(0).toUpperCase() + s.slice(1)).join(" ") // "patients:view" -> "Patients View"
    }))

    const [selected, setSelected] = React.useState<string[]>([])

    React.useEffect(() => {
        if (staff?.permissions_override) {
            // override is { "perm": true, "perm2": false }
            // we want only true ones
            const active = Object.entries(staff.permissions_override)
                .filter(([_, val]) => val === true)
                .map(([key]) => key)
            setSelected(active)
        } else {
            // Default? maybe view patients?
            setSelected(["patients:view"])
        }
    }, [staff])

    return (
        <Sheet open={isOpen} onOpenChange={onClose}>
            <SheetContent>
                <SheetHeader>
                    <SheetTitle>Manage Permissions</SheetTitle>
                    <SheetDescription>
                        Configure granular access for {staff?.first_name}.
                    </SheetDescription>
                </SheetHeader>
                <div className="grid gap-4 py-6 max-h-[60vh] overflow-y-auto">
                    {permissions.map((perm) => (
                        <div key={perm.id} className="flex items-center space-x-2">
                            <Checkbox
                                id={perm.id}
                                checked={selected.includes(perm.id)}
                                onCheckedChange={(checked) => {
                                    if (checked) setSelected([...selected, perm.id])
                                    else setSelected(selected.filter(s => s !== perm.id))
                                }}
                            />
                            <label
                                htmlFor={perm.id}
                                className="text-sm font-medium leading-none peer-disabled:cursor-not-allowed peer-disabled:opacity-70"
                            >
                                {perm.label}
                            </label>
                        </div>
                    ))}
                </div>
                <SheetFooter>
                    <Button className="w-full" onClick={async () => {
                        try {
                            if (!staff) return
                            // Build dictionary
                            const payload: Record<string, boolean> = {}
                            // We set all selected to true. What about unselected? 
                            // If we send only selected=true, backend merges? No, it usually replaces override.
                            // But let's assume we just define what is ON.
                            // Actually, standard practice for "override" is usually replace.
                            selected.forEach(p => payload[p] = true)

                            await staffService.updatePermissions(staff.id, payload)
                            toast.success("Permissions updated successfully")
                            onClose()
                        } catch (e) {
                            toast.error("Failed to update permissions")
                        }
                    }}>
                        Update Permissions
                    </Button>
                </SheetFooter>
            </SheetContent>
        </Sheet>
    )
}
