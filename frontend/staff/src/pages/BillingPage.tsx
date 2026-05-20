import { InvoiceList } from "@/components/billing/invoice-list";
import { BlurFade } from "@/components/ui/blur-fade";
import { Receipt, ShieldCheck, History, Loader2, CreditCard, CheckCircle, Clock, XCircle } from "lucide-react";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { useState, useEffect } from "react";
import { Badge } from "@/components/ui/badge";
import {
    Table,
    TableBody,
    TableCell,
    TableHead,
    TableHeader,
    TableRow,
} from "@/components/ui/table";
import { getPayments, getClaims, type Payment, type InsuranceClaim } from "@/services/billing";
import { toast } from "sonner";

const PAYMENT_METHOD_LABELS: Record<string, string> = {
    cash: "Espèces",
    card: "Carte",
    check: "Chèque",
    insurance: "Assurance",
    mobile_money: "Mobile Money",
};

const CLAIM_STATUS_CONFIG: Record<string, { label: string; color: string }> = {
    pending: { label: "En attente", color: "bg-yellow-100 text-yellow-800 border-yellow-200" },
    submitted: { label: "Soumis", color: "bg-blue-100 text-blue-800 border-blue-200" },
    approved: { label: "Approuvé", color: "bg-green-100 text-green-800 border-green-200" },
    denied: { label: "Refusé", color: "bg-red-100 text-red-800 border-red-200" },
    paid: { label: "Payé", color: "bg-emerald-100 text-emerald-800 border-emerald-200" },
};

function PaymentsHistory() {
    const [payments, setPayments] = useState<Payment[]>([]);
    const [isLoading, setIsLoading] = useState(true);

    useEffect(() => {
        getPayments()
            .then(setPayments)
            .catch(() => toast.error("Impossible de charger l'historique."))
            .finally(() => setIsLoading(false));
    }, []);

    if (isLoading) {
        return (
            <div className="flex justify-center items-center py-16">
                <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
            </div>
        );
    }

    return (
        <div className="rounded-xl border bg-card shadow-sm overflow-hidden">
            <Table>
                <TableHeader>
                    <TableRow className="hover:bg-transparent">
                        <TableHead className="px-6">Patient</TableHead>
                        <TableHead>Facture</TableHead>
                        <TableHead>Mode</TableHead>
                        <TableHead>Réf. Transaction</TableHead>
                        <TableHead>Date</TableHead>
                        <TableHead className="text-right pr-6">Montant</TableHead>
                    </TableRow>
                </TableHeader>
                <TableBody>
                    {payments.length === 0 ? (
                        <TableRow>
                            <TableCell colSpan={6} className="text-center py-16 text-muted-foreground">
                                <CreditCard className="h-10 w-10 mx-auto mb-2 opacity-30" />
                                <p>Aucun paiement enregistré.</p>
                            </TableCell>
                        </TableRow>
                    ) : (
                        payments.map((p) => (
                            <TableRow key={p.id} className="hover:bg-muted/30">
                                <TableCell className="px-6 font-medium">{p.patient_name || "—"}</TableCell>
                                <TableCell className="font-mono text-xs text-muted-foreground">
                                    {p.invoice_number || p.invoice_id?.slice(0, 8).toUpperCase()}
                                </TableCell>
                                <TableCell>
                                    <Badge variant="outline" className="text-xs">
                                        {PAYMENT_METHOD_LABELS[p.method] || p.method}
                                    </Badge>
                                </TableCell>
                                <TableCell className="text-sm text-muted-foreground font-mono">
                                    {p.transaction_ref || "—"}
                                </TableCell>
                                <TableCell className="text-sm text-muted-foreground">
                                    {new Date(p.recorded_at).toLocaleDateString("fr-FR")}
                                </TableCell>
                                <TableCell className="text-right pr-6 font-bold font-mono text-green-700">
                                    +{Number(p.amount).toFixed(2)} USD
                                </TableCell>
                            </TableRow>
                        ))
                    )}
                </TableBody>
            </Table>
        </div>
    );
}

function ClaimsManagement() {
    const [claims, setClaims] = useState<InsuranceClaim[]>([]);
    const [isLoading, setIsLoading] = useState(true);

    useEffect(() => {
        getClaims()
            .then(setClaims)
            .catch(() => toast.error("Impossible de charger les réclamations."))
            .finally(() => setIsLoading(false));
    }, []);

    if (isLoading) {
        return (
            <div className="flex justify-center items-center py-16">
                <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
            </div>
        );
    }

    return (
        <div className="rounded-xl border bg-card shadow-sm overflow-hidden">
            <Table>
                <TableHeader>
                    <TableRow className="hover:bg-transparent">
                        <TableHead className="px-6">N° Dossier</TableHead>
                        <TableHead>Patient</TableHead>
                        <TableHead>Assureur</TableHead>
                        <TableHead>N° Police</TableHead>
                        <TableHead>Montant réclamé</TableHead>
                        <TableHead>Montant approuvé</TableHead>
                        <TableHead>Statut</TableHead>
                    </TableRow>
                </TableHeader>
                <TableBody>
                    {claims.length === 0 ? (
                        <TableRow>
                            <TableCell colSpan={7} className="text-center py-16 text-muted-foreground">
                                <ShieldCheck className="h-10 w-10 mx-auto mb-2 opacity-30" />
                                <p>Aucune réclamation trouvée.</p>
                            </TableCell>
                        </TableRow>
                    ) : (
                        claims.map((claim) => {
                            const cfg = CLAIM_STATUS_CONFIG[claim.status] || { label: claim.status, color: "" };
                            return (
                                <TableRow key={claim.id} className="hover:bg-muted/30">
                                    <TableCell className="px-6 font-mono text-xs font-semibold">
                                        {claim.claim_number}
                                    </TableCell>
                                    <TableCell className="font-medium">{claim.patient_name || "—"}</TableCell>
                                    <TableCell>{claim.insurance_provider}</TableCell>
                                    <TableCell className="text-sm text-muted-foreground">{claim.policy_number}</TableCell>
                                    <TableCell className="font-mono font-semibold">
                                        {Number(claim.amount_claimed).toFixed(2)} USD
                                    </TableCell>
                                    <TableCell className="font-mono text-green-700">
                                        {claim.amount_approved ? `${Number(claim.amount_approved).toFixed(2)} USD` : "—"}
                                    </TableCell>
                                    <TableCell>
                                        <Badge variant="outline" className={`text-xs font-semibold ${cfg.color}`}>
                                            {cfg.label}
                                        </Badge>
                                    </TableCell>
                                </TableRow>
                            );
                        })
                    )}
                </TableBody>
            </Table>
        </div>
    );
}

export default function BillingPage() {
    return (
        <BlurFade delay={0.1} inView>
            <div className="p-6 space-y-6">
                <div className="flex justify-between items-start">
                    <div>
                        <h1 className="text-3xl font-bold tracking-tight">Facturation & Paiements</h1>
                        <p className="text-muted-foreground">Gérez les revenus, les factures des patients et le suivi des assurances.</p>
                    </div>
                </div>

                <Tabs defaultValue="invoices" className="space-y-4">
                    <TabsList>
                        <TabsTrigger value="invoices" className="flex items-center gap-2">
                            <Receipt className="h-4 w-4" />
                            Factures
                        </TabsTrigger>
                        <TabsTrigger value="payments" className="flex items-center gap-2">
                            <History className="h-4 w-4" />
                            Historique Paiements
                        </TabsTrigger>
                        <TabsTrigger value="insurance" className="flex items-center gap-2">
                            <ShieldCheck className="h-4 w-4" />
                            Réclamations Assurance
                        </TabsTrigger>
                    </TabsList>

                    <TabsContent value="invoices" className="space-y-4 pt-2">
                        <InvoiceList />
                    </TabsContent>

                    <TabsContent value="payments" className="pt-2">
                        <PaymentsHistory />
                    </TabsContent>

                    <TabsContent value="insurance" className="pt-2">
                        <ClaimsManagement />
                    </TabsContent>
                </Tabs>
            </div>
        </BlurFade>
    );
}

