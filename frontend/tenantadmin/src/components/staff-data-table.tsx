import * as React from "react"
import type {
    ColumnDef,
    SortingState,
    ColumnFiltersState,
} from "@tanstack/react-table"
import {
    getCoreRowModel,
    useReactTable,
    getPaginationRowModel,
    getSortedRowModel,
    getFilteredRowModel,
} from "@tanstack/react-table"
import { MoreHorizontal, Search, UserPlus } from "lucide-react"

import { Button } from "@/components/ui/button"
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
import { Badge } from "@/components/ui/badge"
import { type StaffMember, staffService } from "@/services/staff-service"
import { toast } from "sonner"
import { StaffFormModal, PermissionsModal } from "@/components/staff-modals"



const StatusBadge = ({ status }: { status: string }) => {
    return (
        <Badge variant={status === "Active" ? "default" : "destructive"}>
            {status}
        </Badge>
    )
}

export function StaffDataTable() {
    const [data, setData] = React.useState<StaffMember[]>([])
    const [_isLoading, setIsLoading] = React.useState(true)
    const [sorting, setSorting] = React.useState<SortingState>([])
    const [columnFilters, setColumnFilters] = React.useState<ColumnFiltersState>([])

    // Modal states
    const [isStaffModalOpen, setIsStaffModalOpen] = React.useState(false)
    const [isPermissionsOpen, setIsPermissionsOpen] = React.useState(false)
    const [selectedStaff, setSelectedStaff] = React.useState<StaffMember | undefined>()

    const fetchStaff = React.useCallback(async () => {
        try {
            setIsLoading(true)
            const staff = await staffService.listStaff()
            setData(staff)
        } catch (error) {
            toast.error("Failed to load staff")
        } finally {
            setIsLoading(false)
        }
    }, [])

    React.useEffect(() => {
        fetchStaff()
    }, [fetchStaff])

    const handleResetPassword = async (_email: string, id: string) => {
        try {
            const res = await staffService.resetPassword(id)
            navigator.clipboard.writeText(res.temporary_password)
            toast.success(`Password reset! Temp: ${res.temporary_password} (copied)`)
        } catch (e) {
            toast.error("Failed to reset password")
        }
    }

    const columns: ColumnDef<StaffMember>[] = [
        {
            accessorKey: "first_name",
            header: "Name",
            cell: ({ row }) => (
                <div className="font-medium">
                    {row.getValue("first_name")} {row.original.last_name}
                </div>
            ),
        },
        {
            accessorKey: "role",
            header: "Role",
            cell: ({ row }) => <div className="capitalize">{row.original.role?.name || "Unknown"}</div>,
        },
        {
            accessorKey: "email",
            header: "Email",
        },
        {
            accessorKey: "is_active",
            header: "Status",
            cell: ({ row }) => <StatusBadge status={row.getValue("is_active") ? "Active" : "Blocked"} />,
        },
        {
            id: "actions",
            cell: ({ row }) => {
                const staff = row.original
                return (
                    <DropdownMenu>
                        <DropdownMenuTrigger asChild>
                            <Button variant="ghost" className="h-8 w-8 p-0">
                                <span className="sr-only">Open menu</span>
                                <MoreHorizontal className="h-4 w-4" />
                            </Button>
                        </DropdownMenuTrigger>
                        <DropdownMenuContent align="end">
                            <DropdownMenuLabel>Actions</DropdownMenuLabel>
                            <DropdownMenuItem onClick={() => {
                                setSelectedStaff(staff)
                                setIsStaffModalOpen(true)
                            }}>
                                Edit Details
                            </DropdownMenuItem>
                            <DropdownMenuItem onClick={() => {
                                setSelectedStaff(staff)
                                setIsPermissionsOpen(true)
                            }}>
                                Manage Permissions
                            </DropdownMenuItem>
                            <DropdownMenuSeparator />
                            <DropdownMenuItem onClick={() => handleResetPassword(staff.email, staff.id)}>
                                Reset Password
                            </DropdownMenuItem>
                            <DropdownMenuItem
                                className="text-destructive"
                                onClick={async () => {
                                    try {
                                        const newStatus = !staff.is_active
                                        await staffService.updateStatus(staff.id, newStatus)
                                        setData(data.map(s => s.id === staff.id ? { ...s, is_active: newStatus } : s))
                                        toast.success(`${staff.first_name} status updated`)
                                    } catch (e) {
                                        toast.error("Failed to update status")
                                    }
                                }}
                            >
                                {staff.is_active ? "Block Access" : "Unblock Access"}
                            </DropdownMenuItem>
                        </DropdownMenuContent>
                    </DropdownMenu>
                )
            },
        },
    ]

    const table = useReactTable({
        data,
        columns,
        getCoreRowModel: getCoreRowModel(),
        getPaginationRowModel: getPaginationRowModel(),
        onSortingChange: setSorting,
        getSortedRowModel: getSortedRowModel(),
        onColumnFiltersChange: setColumnFilters,
        getFilteredRowModel: getFilteredRowModel(),
        state: {
            sorting,
            columnFilters,
        },
    })

    return (
        <div className="space-y-4">
            <div className="flex items-center justify-between">
                <div className="relative w-72">
                    <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
                    <Input
                        placeholder="Search staff..."
                        value={(table.getColumn("firstName")?.getFilterValue() as string) ?? ""}
                        onChange={(event) =>
                            table.getColumn("firstName")?.setFilterValue(event.target.value)
                        }
                        className="pl-8"
                    />
                </div>
                <Button onClick={() => {
                    setSelectedStaff(undefined)
                    setIsStaffModalOpen(true)
                }}>
                    <UserPlus className="mr-2 h-4 w-4" /> Add Staff
                </Button>
            </div>
            <div className="rounded-md border bg-card">
                <Table>
                    <TableHeader>
                        {table.getHeaderGroups().map((headerGroup) => (
                            <TableRow key={headerGroup.id}>
                                {headerGroup.headers.map((header) => {
                                    return (
                                        <TableHead key={header.id}>
                                            {header.isPlaceholder
                                                ? null
                                                : typeof header.column.columnDef.header === "string"
                                                    ? header.column.columnDef.header
                                                    : header.column.columnDef.header as any}
                                        </TableHead>
                                    )
                                })}
                            </TableRow>
                        ))}
                    </TableHeader>
                    <TableBody>
                        {table.getRowModel().rows?.length ? (
                            table.getRowModel().rows.map((row) => (
                                <TableRow
                                    key={row.id}
                                    data-state={row.getIsSelected() && "selected"}
                                >
                                    {row.getVisibleCells().map((cell) => (
                                        <TableCell key={cell.id}>
                                            {cell.column.columnDef.cell
                                                ? typeof cell.column.columnDef.cell === "function"
                                                    ? (cell.column.columnDef.cell as any)(cell.getContext())
                                                    : cell.column.columnDef.cell as any
                                                : cell.getValue() as React.ReactNode}
                                        </TableCell>
                                    ))}
                                </TableRow>
                            ))
                        ) : (
                            <TableRow>
                                <TableCell colSpan={columns.length} className="h-24 text-center">
                                    No results.
                                </TableCell>
                            </TableRow>
                        )}
                    </TableBody>
                </Table>
            </div>
            <div className="flex items-center justify-end space-x-2">
                <Button
                    variant="outline"
                    size="sm"
                    onClick={() => table.previousPage()}
                    disabled={!table.getCanPreviousPage()}
                >
                    Previous
                </Button>
                <Button
                    variant="outline"
                    size="sm"
                    onClick={() => table.nextPage()}
                    disabled={!table.getCanNextPage()}
                >
                    Next
                </Button>
            </div>

            <StaffFormModal
                isOpen={isStaffModalOpen}
                onClose={() => setIsStaffModalOpen(false)}
                onSave={async (newData) => {
                    try {
                        if (selectedStaff) {
                            // Update
                            const updated = await staffService.updateStaff(selectedStaff.id, newData as any)
                            // Refetch or update local
                            setData(data.map(s => s.id === selectedStaff.id ? updated : s))
                            toast.success("Staff details updated")
                        } else {
                            // Create
                            const created = await staffService.createStaff(newData as any)
                            setData([...data, created])
                            toast.success("Staff member invited")
                        }
                    } catch (error: any) {
                        toast.error(error.response?.data?.detail || "Failed to save staff member")
                    }
                }}
                staff={selectedStaff}
            />

            <PermissionsModal
                isOpen={isPermissionsOpen}
                onClose={() => setIsPermissionsOpen(false)}
                staff={selectedStaff}
            />
        </div>
    )
}
