import { TenantsTable } from "@/components/tenants-table"

export default function Tenants() {
    return (
        <div className="flex flex-1 flex-col gap-4 p-4">
            <div className="flex-1 rounded-xl md:min-h-min">
                <TenantsTable />
            </div>
        </div>
    )
}
