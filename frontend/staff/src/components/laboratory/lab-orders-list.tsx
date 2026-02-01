import { useState, useEffect } from "react";
import {
    Table,
    TableBody,
    TableCell,
    TableHead,
    TableHeader,
    TableRow
} from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
    FlaskConical,
    ArrowRight,
    Loader2
} from "lucide-react";
import { getLabOrders } from "@/services/lab";
import { toast } from "sonner";
import { format, parseISO } from "date-fns";

export function LabOrdersList() {
    const [orders, setOrders] = useState<any[]>([]);
    const [isLoading, setIsLoading] = useState(true);
    const [filter, setFilter] = useState("All");

    useEffect(() => {
        fetchOrders();
    }, []);

    const fetchOrders = async () => {
        setIsLoading(true);
        try {
            const data = await getLabOrders();
            setOrders(data);
        } catch (err) {
            toast.error("Échec du chargement des ordres de lab.");
        } finally {
            setIsLoading(false);
        }
    };

    const filteredOrders = orders.filter(order =>
        filter === "All" || order.status === filter
    );

    const getStatusStyle = (status: string) => {
        switch (status.toLowerCase()) {
            case "pending": return "bg-blue-100 text-blue-700 border-none";
            case "in_progress": return "bg-amber-100 text-amber-700 border-none";
            case "completed": return "bg-emerald-100 text-emerald-700 border-none";
            case "cancelled": return "bg-rose-100 text-rose-700 border-none";
            default: return "bg-slate-100 text-slate-700";
        }
    };

    const getPriorityStyle = (priority: string) => {
        switch (priority.toLowerCase()) {
            case "urgent": return "bg-rose-500 text-white animate-pulse shadow-rose-200 shadow-lg";
            case "stat": return "bg-orange-500 text-white shadow-orange-200 shadow-lg";
            default: return "bg-slate-100 text-slate-500";
        }
    };

    return (
        <div className="space-y-8">
            <div className="flex items-center gap-3 overflow-x-auto pb-4 scrollbar-none">
                {["All", "pending", "in_progress", "completed", "cancelled"].map((s) => (
                    <Button
                        key={s}
                        variant={filter === s ? "default" : "outline"}
                        className={cn(
                            "rounded-2xl font-black px-6 h-10 transition-all uppercase text-[10px] tracking-widest",
                            filter === s ? "bg-primary shadow-lg shadow-primary/20 scale-105" : "border-slate-100 bg-white text-slate-400"
                        )}
                        onClick={() => setFilter(s)}
                    >
                        {s === "All" ? "Tous les ordres" : s}
                    </Button>
                ))}
            </div>

            <div className="rounded-[2.5rem] border-none bg-white shadow-2xl shadow-slate-200/50 overflow-hidden">
                <Table>
                    <TableHeader className="bg-slate-50/50">
                        <TableRow className="border-slate-50 hover:bg-transparent">
                            <TableHead className="font-black text-slate-400 uppercase text-[10px] tracking-widest px-8 h-16">Ordre / Date</TableHead>
                            <TableHead className="font-black text-slate-400 uppercase text-[10px] tracking-widest h-16">Patient</TableHead>
                            <TableHead className="font-black text-slate-400 uppercase text-[10px] tracking-widest h-16">Analyse</TableHead>
                            <TableHead className="font-black text-slate-400 uppercase text-[10px] tracking-widest h-16 text-center">Priorité</TableHead>
                            <TableHead className="font-black text-slate-400 uppercase text-[10px] tracking-widest h-16">Statut</TableHead>
                            <TableHead className="font-black text-slate-400 uppercase text-[10px] tracking-widest h-16 text-right pr-8">Action</TableHead>
                        </TableRow>
                    </TableHeader>
                    <TableBody>
                        {isLoading ? (
                            <TableRow>
                                <TableCell colSpan={6} className="h-64 text-center">
                                    <div className="flex flex-col items-center justify-center gap-4">
                                        <Loader2 className="h-10 w-10 animate-spin text-primary" />
                                        <p className="font-black text-slate-400 text-sm">Scan des protocoles de laboratoire...</p>
                                    </div>
                                </TableCell>
                            </TableRow>
                        ) : filteredOrders.length > 0 ? (
                            filteredOrders.map((order) => (
                                <TableRow key={order.id} className="group border-slate-50 hover:bg-slate-50/50 transition-colors">
                                    <TableCell className="px-8 py-6">
                                        <div className="font-black text-slate-900 tracking-tighter">#{order.id.split('-')[0]}</div>
                                        <div className="text-[10px] font-black text-slate-300 uppercase mt-1">
                                            {order.created_at ? format(parseISO(order.created_at), "dd MMM HH:mm") : "N/A"}
                                        </div>
                                    </TableCell>
                                    <TableCell>
                                        <div className="flex items-center gap-3">
                                            <div className="h-8 w-8 rounded-lg bg-slate-100 flex items-center justify-center text-slate-400 text-xs font-black">
                                                {order.patient_name?.charAt(0)}
                                            </div>
                                            <div>
                                                <div className="font-black text-slate-800 text-sm">{order.patient_name}</div>
                                                <div className="text-[10px] font-bold text-slate-400 uppercase tracking-tighter">PROVIDER: {order.ordering_provider_name}</div>
                                            </div>
                                        </div>
                                    </TableCell>
                                    <TableCell>
                                        <div className="flex items-center gap-2">
                                            <div className="bg-primary/5 p-2 rounded-xl">
                                                <FlaskConical className="h-4 w-4 text-primary" />
                                            </div>
                                            <span className="font-bold text-slate-600 text-sm truncate max-w-[200px]">
                                                {order.tests?.map((t: any) => t.name).join(", ") || "Analyses multiples"}
                                            </span>
                                        </div>
                                    </TableCell>
                                    <TableCell className="text-center">
                                        <Badge className={cn("font-black text-[9px] uppercase tracking-widest px-3 py-1 rounded-lg border-none", getPriorityStyle(order.priority || "routine"))}>
                                            {order.priority || "routine"}
                                        </Badge>
                                    </TableCell>
                                    <TableCell>
                                        <Badge className={cn("font-black text-[9px] uppercase tracking-widest px-3 py-1 rounded-lg border-none", getStatusStyle(order.status))}>
                                            {order.status}
                                        </Badge>
                                    </TableCell>
                                    <TableCell className="text-right pr-8">
                                        <Button className="rounded-xl font-black text-[10px] tracking-widest bg-slate-900 hover:bg-primary transition-all shadow-lg hover:shadow-primary/20 h-10">
                                            RÉSULTATS
                                            <ArrowRight className="ml-2 h-4 w-4" />
                                        </Button>
                                    </TableCell>
                                </TableRow>
                            ))
                        ) : (
                            <TableRow>
                                <TableCell colSpan={6} className="h-32 text-center text-slate-400 font-bold italic">
                                    Aucun ordre de laboratoire en attente.
                                </TableCell>
                            </TableRow>
                        )}
                    </TableBody>
                </Table>
            </div>
        </div>
    );
}

function cn(...classes: any[]) {
    return classes.filter(Boolean).join(' ');
}
