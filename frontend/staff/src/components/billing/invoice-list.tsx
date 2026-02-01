import { useState, useEffect } from "react";
import {
    FileText,
    Search,
    Filter,
    Plus,
    Download,
    MoreVertical,
    CreditCard,
    Loader2
} from "lucide-react";
import {
    Table,
    TableBody,
    TableCell,
    TableHead,
    TableHeader,
    TableRow
} from "@/components/ui/table";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import {
    DropdownMenu,
    DropdownMenuContent,
    DropdownMenuItem,
    DropdownMenuTrigger,
    DropdownMenuSeparator
} from "@/components/ui/dropdown-menu";
import { getInvoices } from "@/services/billing";
import { toast } from "sonner";
import { format, parseISO } from "date-fns";
import { fr } from "date-fns/locale";

export function InvoiceList() {
    const [invoices, setInvoices] = useState<any[]>([]);
    const [isLoading, setIsLoading] = useState(true);
    const [search, setSearch] = useState("");
    const [statusFilter, setStatusFilter] = useState("all");

    useEffect(() => {
        fetchInvoices();
    }, []);

    const fetchInvoices = async () => {
        setIsLoading(true);
        try {
            const data = await getInvoices();
            setInvoices(data);
        } catch (err) {
            toast.error("Impossible de charger le grand-livre des factures.");
        } finally {
            setIsLoading(false);
        }
    };

    const filteredInvoices = invoices.filter(inv => {
        const matchesSearch = (inv.patient_name || "").toLowerCase().includes(search.toLowerCase()) ||
            inv.id.toLowerCase().includes(search.toLowerCase());
        const matchesStatus = statusFilter === "all" || inv.status === statusFilter;
        return matchesSearch && matchesStatus;
    });

    const getStatusStyle = (status: string) => {
        switch (status.toLowerCase()) {
            case "paid": return "bg-emerald-100 text-emerald-700 border-none font-black";
            case "partial": return "bg-blue-100 text-blue-700 border-none font-black";
            case "issued": return "bg-amber-100 text-amber-700 border-none font-black";
            case "overdue": return "bg-rose-100 text-rose-700 border-none font-black";
            default: return "bg-slate-100";
        }
    };

    const getStatusLabel = (status: string) => {
        switch (status.toLowerCase()) {
            case "paid": return "Payée";
            case "partial": return "Partiel";
            case "issued": return "Émise";
            case "overdue": return "En retard";
            default: return status;
        }
    };

    return (
        <div className="space-y-8">
            <div className="flex flex-col md:flex-row justify-between items-center gap-6">
                <div className="flex items-center gap-4 flex-1 w-full max-w-xl">
                    <div className="relative flex-1">
                        <Search className="absolute left-5 top-4 h-5 w-5 text-slate-400" />
                        <Input
                            placeholder="Rechercher par patient, No facture..."
                            className="pl-14 h-14 rounded-2xl border-slate-100 shadow-xl shadow-slate-100/50 bg-white font-bold focus:border-emerald-500"
                            value={search}
                            onChange={(e) => setSearch(e.target.value)}
                        />
                    </div>
                    <DropdownMenu>
                        <DropdownMenuTrigger asChild>
                            <Button variant="outline" className="h-14 w-14 rounded-2xl border-slate-100 bg-white shadow-xl shadow-slate-100/50">
                                <Filter className="h-5 w-5 text-slate-400" />
                            </Button>
                        </DropdownMenuTrigger>
                        <DropdownMenuContent align="end" className="rounded-2xl border-none shadow-2xl p-2 min-w-[150px]">
                            <DropdownMenuItem className="rounded-xl font-bold py-3" onClick={() => setStatusFilter("all")}>Tous</DropdownMenuItem>
                            <DropdownMenuItem className="rounded-xl font-bold py-3" onClick={() => setStatusFilter("paid")}>Payées</DropdownMenuItem>
                            <DropdownMenuItem className="rounded-xl font-bold py-3" onClick={() => setStatusFilter("partial")}>Partielles</DropdownMenuItem>
                            <DropdownMenuItem className="rounded-xl font-bold py-3" onClick={() => setStatusFilter("issued")}>Émises</DropdownMenuItem>
                        </DropdownMenuContent>
                    </DropdownMenu>
                </div>
                <div className="flex items-center gap-4 w-full md:w-auto">
                    <Button variant="outline" className="flex-1 md:flex-none h-14 rounded-2xl font-black border-slate-100 bg-white">
                        <Download className="mr-3 h-5 w-5" />
                        EXPORTER
                    </Button>
                    <Button className="flex-1 md:flex-none h-14 bg-emerald-600 hover:bg-emerald-700 text-white font-black rounded-2xl px-8 shadow-xl shadow-emerald-600/20 transition-all hover:scale-[1.02]">
                        <Plus className="mr-3 h-5 w-5" />
                        NOUVELLE FACTURE
                    </Button>
                </div>
            </div>

            <div className="rounded-[2.5rem] border-none bg-white shadow-2xl shadow-slate-200/50 overflow-hidden">
                <Table>
                    <TableHeader className="bg-slate-50/50">
                        <TableRow className="border-slate-50 hover:bg-transparent">
                            <TableHead className="font-black text-slate-400 uppercase text-[10px] tracking-widest px-8 h-16 w-[180px]">Facture #</TableHead>
                            <TableHead className="font-black text-slate-400 uppercase text-[10px] tracking-widest h-16">Patient</TableHead>
                            <TableHead className="font-black text-slate-400 uppercase text-[10px] tracking-widest h-16">Date d'émission</TableHead>
                            <TableHead className="font-black text-slate-400 uppercase text-[10px] tracking-widest h-16">Total</TableHead>
                            <TableHead className="font-black text-slate-400 uppercase text-[10px] tracking-widest h-16">Solde dû</TableHead>
                            <TableHead className="font-black text-slate-400 uppercase text-[10px] tracking-widest h-16">Statut</TableHead>
                            <TableHead className="font-black text-slate-400 uppercase text-[10px] tracking-widest h-16 text-right pr-8">Actions</TableHead>
                        </TableRow>
                    </TableHeader>
                    <TableBody>
                        {isLoading ? (
                            <TableRow>
                                <TableCell colSpan={7} className="h-64 text-center">
                                    <div className="flex flex-col items-center justify-center gap-4">
                                        <Loader2 className="h-10 w-10 animate-spin text-emerald-600" />
                                        <p className="font-black text-slate-400 text-sm">Récupération des données comptables...</p>
                                    </div>
                                </TableCell>
                            </TableRow>
                        ) : filteredInvoices.length > 0 ? (
                            filteredInvoices.map((inv) => (
                                <TableRow key={inv.id} className="group border-slate-50 hover:bg-slate-50/50 transition-colors">
                                    <TableCell className="px-8 py-6">
                                        <div className="font-black text-slate-900 font-mono text-xs tracking-tight">INV-{inv.id.split('-')[0].toUpperCase()}</div>
                                    </TableCell>
                                    <TableCell>
                                        <span className="font-black text-slate-800 text-sm">{inv.patient_name || "Patient SentryMed"}</span>
                                    </TableCell>
                                    <TableCell className="text-sm font-bold text-slate-500">
                                        {inv.issue_date ? format(parseISO(inv.issue_date), "dd MMM yyyy", { locale: fr }) : "Date inconnue"}
                                    </TableCell>
                                    <TableCell className="font-black text-slate-900">
                                        ${(inv.total_amount || 0).toFixed(2)}
                                    </TableCell>
                                    <TableCell>
                                        <span className={cn("font-black", (inv.balance_due || 0) > 0 ? "text-rose-500" : "text-emerald-500")}>
                                            ${(inv.balance_due || 0).toFixed(2)}
                                        </span>
                                    </TableCell>
                                    <TableCell>
                                        <Badge className={cn("text-[9px] uppercase tracking-widest px-3 py-1 rounded-lg", getStatusStyle(inv.status))}>
                                            {getStatusLabel(inv.status)}
                                        </Badge>
                                    </TableCell>
                                    <TableCell className="text-right pr-8">
                                        <DropdownMenu>
                                            <DropdownMenuTrigger asChild>
                                                <Button variant="ghost" size="icon" className="h-10 w-10 text-slate-300 hover:text-emerald-600 rounded-xl">
                                                    <MoreVertical className="h-5 w-5" />
                                                </Button>
                                            </DropdownMenuTrigger>
                                            <DropdownMenuContent align="end" className="rounded-2xl border-none shadow-2xl p-2 min-w-[180px]">
                                                <DropdownMenuItem className="rounded-xl font-bold py-3">
                                                    <FileText className="mr-3 h-4 w-4" />
                                                    Détails / PDF
                                                </DropdownMenuItem>
                                                <DropdownMenuItem className="rounded-xl font-bold py-3 text-emerald-600 focus:text-emerald-600 focus:bg-emerald-50">
                                                    <CreditCard className="mr-3 h-4 w-4" />
                                                    Encaisser
                                                </DropdownMenuItem>
                                                <DropdownMenuSeparator className="my-1 bg-slate-50" />
                                                <DropdownMenuItem className="rounded-xl font-bold py-3 text-rose-500 focus:text-rose-500 focus:bg-rose-50">
                                                    Annuler Facture
                                                </DropdownMenuItem>
                                            </DropdownMenuContent>
                                        </DropdownMenu>
                                    </TableCell>
                                </TableRow>
                            ))
                        ) : (
                            <TableRow>
                                <TableCell colSpan={7} className="h-32 text-center text-slate-300 font-bold italic">
                                    Aucune facture enregistrée pour cette période.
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
