import { useState, useEffect } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { BlurFade } from "@/components/ui/blur-fade";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
    Table,
    TableBody,
    TableCell,
    TableHead,
    TableHeader,
    TableRow,
} from "@/components/ui/table";
import {
    Dialog,
    DialogContent,
    DialogHeader,
    DialogTitle,
} from "@/components/ui/dialog";
import {
    Pill,
    Search,
    Eye,
    FileDown,
    CheckCircle,
    Clock,
    XCircle,
    Package,
    Loader2,
} from "lucide-react";
import { toast } from "sonner";
import { getPrescriptions, signPrescription, type Prescription } from "@/services/prescriptions";
import api from "@/lib/api";

const STATUS_CONFIG: Record<string, { label: string; color: string; Icon: typeof Clock }> = {
    draft: { label: "Brouillon", color: "bg-yellow-100 text-yellow-800 border-yellow-200", Icon: Clock },
    signed: { label: "Signé", color: "bg-blue-100 text-blue-800 border-blue-200", Icon: CheckCircle },
    dispensed: { label: "Dispensé", color: "bg-green-100 text-green-800 border-green-200", Icon: Package },
    cancelled: { label: "Annulé", color: "bg-red-100 text-red-800 border-red-200", Icon: XCircle },
};

export default function PrescriptionsPage() {
    const { slug } = useParams<{ slug: string }>();
    const navigate = useNavigate();
    const [prescriptions, setPrescriptions] = useState<Prescription[]>([]);
    const [isLoading, setIsLoading] = useState(true);
    const [search, setSearch] = useState("");
    const [selectedRx, setSelectedRx] = useState<Prescription | null>(null);
    const [isSigning, setIsSigning] = useState<string | null>(null);

    useEffect(() => {
        fetchPrescriptions();
    }, []);

    const fetchPrescriptions = async () => {
        setIsLoading(true);
        try {
            const data = await getPrescriptions();
            setPrescriptions(data);
        } catch {
            toast.error("Impossible de charger les ordonnances.");
        } finally {
            setIsLoading(false);
        }
    };

    const handleSign = async (id: string) => {
        setIsSigning(id);
        try {
            await signPrescription(id);
            toast.success("Ordonnance signée et envoyée en pharmacie.");
            fetchPrescriptions();
        } catch {
            toast.error("Échec de la signature.");
        } finally {
            setIsSigning(null);
        }
    };

    const handleDownloadPdf = async (id: string) => {
        try {
            const response = await api.get(`/prescriptions/${id}/pdf`, { responseType: "blob" });
            const url = window.URL.createObjectURL(new Blob([response.data]));
            const link = document.createElement("a");
            link.href = url;
            link.setAttribute("download", `ordonnance-${id}.pdf`);
            document.body.appendChild(link);
            link.click();
            link.remove();
            window.URL.revokeObjectURL(url);
        } catch {
            toast.error("Impossible de télécharger le PDF.");
        }
    };

    const filtered = prescriptions.filter((rx) => {
        if (!search) return true;
        const q = search.toLowerCase();
        return (
            (rx.patient_name || "").toLowerCase().includes(q) ||
            rx.id.toLowerCase().includes(q) ||
            rx.status.toLowerCase().includes(q)
        );
    });

    const counts = {
        draft: prescriptions.filter((r) => r.status === "draft").length,
        signed: prescriptions.filter((r) => r.status === "signed").length,
        dispensed: prescriptions.filter((r) => r.status === "dispensed").length,
    };

    return (
        <BlurFade delay={0.1} inView>
            <div className="p-6 space-y-6">
                {/* Header */}
                <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
                    <div>
                        <h1 className="text-3xl font-bold tracking-tight">Ordonnances</h1>
                        <p className="text-muted-foreground">
                            Gérez les prescriptions médicales et leur cycle de dispensation.
                        </p>
                    </div>
                </div>

                {/* Stats */}
                <div className="grid grid-cols-3 gap-4">
                    <div className="rounded-xl border bg-card p-4 shadow-sm">
                        <div className="flex items-center gap-2 mb-1">
                            <Clock className="h-4 w-4 text-yellow-500" />
                            <p className="text-xs font-medium text-muted-foreground uppercase tracking-wider">Brouillons</p>
                        </div>
                        <p className="text-3xl font-bold font-mono">{counts.draft}</p>
                    </div>
                    <div className="rounded-xl border bg-card p-4 shadow-sm">
                        <div className="flex items-center gap-2 mb-1">
                            <CheckCircle className="h-4 w-4 text-blue-500" />
                            <p className="text-xs font-medium text-muted-foreground uppercase tracking-wider">Signées</p>
                        </div>
                        <p className="text-3xl font-bold font-mono">{counts.signed}</p>
                    </div>
                    <div className="rounded-xl border bg-card p-4 shadow-sm">
                        <div className="flex items-center gap-2 mb-1">
                            <Package className="h-4 w-4 text-green-500" />
                            <p className="text-xs font-medium text-muted-foreground uppercase tracking-wider">Dispensées</p>
                        </div>
                        <p className="text-3xl font-bold font-mono">{counts.dispensed}</p>
                    </div>
                </div>

                {/* Search + Table */}
                <div className="rounded-xl border bg-card shadow-sm overflow-hidden">
                    <div className="p-4 border-b flex items-center gap-4">
                        <div className="relative flex-1 max-w-sm">
                            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                            <Input
                                placeholder="Rechercher par patient, ID..."
                                className="pl-9"
                                value={search}
                                onChange={(e) => setSearch(e.target.value)}
                            />
                        </div>
                    </div>
                    <Table>
                        <TableHeader>
                            <TableRow className="hover:bg-transparent">
                                <TableHead className="px-6">Patient</TableHead>
                                <TableHead>ID Ordonnance</TableHead>
                                <TableHead>Médicaments</TableHead>
                                <TableHead>Date</TableHead>
                                <TableHead>Statut</TableHead>
                                <TableHead className="text-right pr-6">Actions</TableHead>
                            </TableRow>
                        </TableHeader>
                        <TableBody>
                            {isLoading ? (
                                <TableRow>
                                    <TableCell colSpan={6} className="text-center py-16">
                                        <Loader2 className="h-6 w-6 animate-spin mx-auto text-muted-foreground" />
                                    </TableCell>
                                </TableRow>
                            ) : filtered.length === 0 ? (
                                <TableRow>
                                    <TableCell colSpan={6} className="text-center py-16 text-muted-foreground">
                                        <Pill className="h-10 w-10 mx-auto mb-2 opacity-30" />
                                        <p>Aucune ordonnance trouvée.</p>
                                    </TableCell>
                                </TableRow>
                            ) : (
                                filtered.map((rx) => {
                                    const cfg = STATUS_CONFIG[rx.status] || STATUS_CONFIG.draft;
                                    return (
                                        <TableRow key={rx.id} className="hover:bg-muted/30">
                                            <TableCell className="px-6 font-medium">
                                                {rx.patient_name || "—"}
                                            </TableCell>
                                            <TableCell className="font-mono text-xs text-muted-foreground">
                                                {rx.id.slice(0, 8).toUpperCase()}
                                            </TableCell>
                                            <TableCell>
                                                <span className="text-sm text-muted-foreground">
                                                    {rx.items?.length ?? 0} médicament(s)
                                                </span>
                                            </TableCell>
                                            <TableCell className="text-sm text-muted-foreground">
                                                {new Date(rx.created_at).toLocaleDateString("fr-FR")}
                                            </TableCell>
                                            <TableCell>
                                                <Badge
                                                    variant="outline"
                                                    className={`text-xs font-semibold ${cfg.color}`}
                                                >
                                                    <cfg.Icon className="h-3 w-3 mr-1" />
                                                    {cfg.label}
                                                </Badge>
                                            </TableCell>
                                            <TableCell className="text-right pr-6">
                                                <div className="flex items-center justify-end gap-2">
                                                    <Button
                                                        variant="ghost"
                                                        size="sm"
                                                        onClick={() => setSelectedRx(rx)}
                                                        title="Voir les détails"
                                                    >
                                                        <Eye className="h-4 w-4" />
                                                    </Button>
                                                    <Button
                                                        variant="ghost"
                                                        size="sm"
                                                        onClick={() => handleDownloadPdf(rx.id)}
                                                        title="Télécharger PDF"
                                                    >
                                                        <FileDown className="h-4 w-4" />
                                                    </Button>
                                                    {rx.status === "draft" && (
                                                        <Button
                                                            size="sm"
                                                            className="bg-primary hover:bg-primary/90 text-white"
                                                            onClick={() => handleSign(rx.id)}
                                                            disabled={isSigning === rx.id}
                                                        >
                                                            {isSigning === rx.id ? (
                                                                <Loader2 className="h-3 w-3 animate-spin mr-1" />
                                                            ) : (
                                                                <CheckCircle className="h-3 w-3 mr-1" />
                                                            )}
                                                            Signer
                                                        </Button>
                                                    )}
                                                </div>
                                            </TableCell>
                                        </TableRow>
                                    );
                                })
                            )}
                        </TableBody>
                    </Table>
                </div>
            </div>

            {/* Detail Dialog */}
            <Dialog open={!!selectedRx} onOpenChange={() => setSelectedRx(null)}>
                <DialogContent className="max-w-lg">
                    <DialogHeader>
                        <DialogTitle className="flex items-center gap-2">
                            <Pill className="h-5 w-5 text-primary" />
                            Détail de l'ordonnance
                        </DialogTitle>
                    </DialogHeader>
                    {selectedRx && (
                        <div className="space-y-4">
                            <div className="grid grid-cols-2 gap-3 text-sm">
                                <div>
                                    <span className="text-muted-foreground text-xs uppercase tracking-wider">Patient</span>
                                    <p className="font-semibold">{selectedRx.patient_name || "—"}</p>
                                </div>
                                <div>
                                    <span className="text-muted-foreground text-xs uppercase tracking-wider">Statut</span>
                                    <div className="mt-1">
                                        <Badge
                                            variant="outline"
                                            className={`text-xs font-semibold ${STATUS_CONFIG[selectedRx.status]?.color}`}
                                        >
                                            {STATUS_CONFIG[selectedRx.status]?.label}
                                        </Badge>
                                    </div>
                                </div>
                            </div>
                            {selectedRx.notes && (
                                <div>
                                    <p className="text-xs text-muted-foreground uppercase tracking-wider mb-1">Notes</p>
                                    <p className="text-sm bg-muted/50 rounded-lg p-3">{selectedRx.notes}</p>
                                </div>
                            )}
                            <div>
                                <p className="text-xs text-muted-foreground uppercase tracking-wider mb-2">Médicaments prescrits</p>
                                <div className="space-y-2">
                                    {selectedRx.items?.map((item, idx) => (
                                        <div key={idx} className="rounded-lg border bg-muted/30 p-3 text-sm">
                                            <p className="font-semibold text-foreground">{item.drug_name}</p>
                                            <p className="text-muted-foreground">
                                                {item.dosage} — {item.frequency} — {item.duration}
                                            </p>
                                            {item.instructions && (
                                                <p className="text-xs text-muted-foreground mt-1 italic">{item.instructions}</p>
                                            )}
                                        </div>
                                    ))}
                                </div>
                            </div>
                            <div className="flex justify-end gap-2 pt-2">
                                <Button variant="outline" onClick={() => handleDownloadPdf(selectedRx.id)}>
                                    <FileDown className="h-4 w-4 mr-2" />
                                    Télécharger PDF
                                </Button>
                                {selectedRx.status === "draft" && (
                                    <Button
                                        className="bg-primary hover:bg-primary/90"
                                        onClick={() => {
                                            handleSign(selectedRx.id);
                                            setSelectedRx(null);
                                        }}
                                    >
                                        <CheckCircle className="h-4 w-4 mr-2" />
                                        Signer l'ordonnance
                                    </Button>
                                )}
                            </div>
                        </div>
                    )}
                </DialogContent>
            </Dialog>
        </BlurFade>
    );
}
