import { useGlobalStats } from "@/hooks/useGlobalStats"
import { Loader2 } from "lucide-react"
import { RevenueChart } from "@/components/revenue-chart"
import NumberTicker from "@/components/magicui/number-ticker"

export default function Overview() {
    const { stats, isLoading } = useGlobalStats()

    return (
        <div className="flex flex-1 flex-col gap-4 p-4">
            <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
                <div className="rounded-xl border bg-card text-card-foreground shadow p-6">
                    <div className="flex flex-col space-y-1.5 pb-2">
                        <h3 className="font-semibold leading-none tracking-tight text-muted-foreground text-sm uppercase">Total Tenants</h3>
                    </div>
                    <div className="text-3xl font-bold tracking-tighter">
                        {isLoading ? (
                            <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
                        ) : (
                            <NumberTicker value={stats?.total_tenants || 0} />
                        )}
                    </div>
                    <p className="text-xs text-muted-foreground mt-2">
                        Registered medical institutions
                    </p>
                </div>

                <div className="rounded-xl border bg-card text-card-foreground shadow p-6">
                    <div className="flex flex-col space-y-1.5 pb-2">
                        <h3 className="font-semibold leading-none tracking-tight text-muted-foreground text-sm uppercase">Active Instances</h3>
                    </div>
                    <div className="text-3xl font-bold tracking-tighter">
                        {isLoading ? (
                            <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
                        ) : (
                            <div className="flex items-center gap-2">
                                <span className="relative flex h-3 w-3">
                                    <span className={`animate-ping absolute inline-flex h-full w-full rounded-full opacity-75 ${stats?.active_tenants ? 'bg-green-400' : 'bg-gray-400'}`}></span>
                                    <span className={`relative inline-flex rounded-full h-3 w-3 ${stats?.active_tenants ? 'bg-green-500' : 'bg-gray-500'}`}></span>
                                </span>
                                {stats?.active_tenants || 0} / {stats?.total_tenants || 0}
                            </div>
                        )}
                    </div>
                    <p className="text-xs text-muted-foreground mt-2">Operational tenants</p>
                </div>

                <div className="rounded-xl border bg-card text-card-foreground shadow p-6">
                    <div className="flex flex-col space-y-1.5 pb-2">
                        <h3 className="font-semibold leading-none tracking-tight text-muted-foreground text-sm uppercase">Suspended</h3>
                    </div>
                    <div className="text-3xl font-bold tracking-tighter">
                        {isLoading ? (
                            <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
                        ) : (
                            <NumberTicker value={stats?.suspended_tenants || 0} />
                        )}
                    </div>
                    <p className="text-xs text-muted-foreground mt-2">
                        Requires attention
                    </p>
                </div>
            </div>

            <div className="rounded-xl border bg-card text-card-foreground shadow">
                <RevenueChart />
            </div>
        </div>
    )
}
