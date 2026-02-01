import { useState, useEffect } from "react";
import { DollarSign, Receipt, Clock, TrendingUp, ArrowRight, CreditCard, AlertCircle, Loader2 } from "lucide-react";
import { BlurFade } from "@/components/ui/blur-fade";
import { NumberTicker } from "@/components/ui/number-ticker";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";
import { getInvoices } from "@/services/billing";
import type { Invoice } from "@/services/billing";
import { toast } from "sonner";
import { useNavigate } from "react-router-dom";

export function BillingDashboard() {
    const [invoices, setInvoices] = useState<Invoice[]>([]);
    const [loading, setLoading] = useState(true);
    const navigate = useNavigate();

    useEffect(() => {
        const fetchInvoices = async () => {
            try {
                setLoading(true);
                const data = await getInvoices();
                setInvoices(Array.isArray(data) ? data : []);
            } catch (error) {
                console.error("Failed to load billing dashboard", error);
                toast.error("Erreur lors du chargement des factures");
            } finally {
                setLoading(false);
            }
        };

        fetchInvoices();
    }, []);

    if (loading) {
        return <div className="p-8 flex justify-center text-muted-foreground"><Loader2 className="animate-spin h-8 w-8" /></div>;
    }

    const billingStats = {
        pendingInvoices: invoices.filter(i => i.status === "pending").length,
        overdueInvoices: invoices.filter(i => i.status === "overdue").length,
        todayRevenue: invoices.filter(i => i.status === "paid").reduce((sum, i) => sum + (i.amount_paid || 0), 0),
        pendingAmount: invoices.filter(i => i.status === "pending" || i.status === "partial").reduce((sum, i) => sum + (i.balance_due || 0), 0),
    };

    const recentInvoices = invoices.slice(0, 5);

    const collectionProgress = {
        collected: billingStats.todayRevenue,
        pending: billingStats.pendingAmount,
        total: billingStats.todayRevenue + billingStats.pendingAmount,
    };

    const collectionPercent = collectionProgress.total > 0
        ? Math.round((collectionProgress.collected / collectionProgress.total) * 100)
        : 0;

    return (
        <BlurFade delay={0.1} inView>
            <div className="space-y-6">
                {/* Quick Stats */}
                <div className="grid gap-4 md:grid-cols-4">
                    <Card className="bg-gradient-to-br from-green-500/10 to-green-600/5 border-green-500/20">
                        <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                            <CardTitle className="text-sm font-medium">Recettes Totales</CardTitle>
                            <DollarSign className="h-4 w-4 text-green-500" />
                        </CardHeader>
                        <CardContent>
                            <div className="text-2xl font-bold flex items-center">
                                <NumberTicker value={billingStats.todayRevenue} />
                                <span className="ml-1 text-sm font-normal text-muted-foreground">HTG</span>
                            </div>
                            <p className="text-xs text-muted-foreground">encaissé</p>
                        </CardContent>
                    </Card>

                    <Card className="bg-gradient-to-br from-blue-500/10 to-blue-600/5 border-blue-500/20">
                        <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                            <CardTitle className="text-sm font-medium">En Attente</CardTitle>
                            <Clock className="h-4 w-4 text-blue-500" />
                        </CardHeader>
                        <CardContent>
                            <div className="text-2xl font-bold">
                                <NumberTicker value={billingStats.pendingInvoices} />
                            </div>
                            <p className="text-xs text-muted-foreground">factures</p>
                        </CardContent>
                    </Card>

                    <Card className="bg-gradient-to-br from-amber-500/10 to-amber-600/5 border-amber-500/20">
                        <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                            <CardTitle className="text-sm font-medium">Montant Dû</CardTitle>
                            <Receipt className="h-4 w-4 text-amber-500" />
                        </CardHeader>
                        <CardContent>
                            <div className="text-2xl font-bold flex items-center">
                                <NumberTicker value={billingStats.pendingAmount} />
                                <span className="ml-1 text-sm font-normal text-muted-foreground">HTG</span>
                            </div>
                            <Progress value={collectionPercent} className="h-2 mt-2" />
                        </CardContent>
                    </Card>

                    <Card className="bg-gradient-to-br from-red-500/10 to-red-600/5 border-red-500/20">
                        <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                            <CardTitle className="text-sm font-medium">Impayés</CardTitle>
                            <AlertCircle className="h-4 w-4 text-red-500" />
                        </CardHeader>
                        <CardContent>
                            <div className="text-2xl font-bold">
                                <NumberTicker value={billingStats.overdueInvoices} />
                            </div>
                            <p className="text-xs text-muted-foreground">en retard</p>
                        </CardContent>
                    </Card>
                </div>

                {/* Quick Actions */}
                <div className="grid gap-4 md:grid-cols-3">
                    <Button className="h-20 text-lg gap-3 bg-gradient-to-r from-green-600 to-green-700 hover:from-green-700 hover:to-green-800" onClick={() => navigate('/billing/invoices/new')}>
                        <Receipt className="h-6 w-6" />
                        Nouvelle Facture
                    </Button>
                    <Button className="h-20 text-lg gap-3 bg-gradient-to-r from-blue-600 to-blue-700 hover:from-blue-700 hover:to-blue-800" onClick={() => navigate('/billing/payments/new')}>
                        <CreditCard className="h-6 w-6" />
                        Enregistrer Paiement
                    </Button>
                    <Button className="h-20 text-lg gap-3 bg-gradient-to-r from-purple-600 to-purple-700 hover:from-purple-700 hover:to-purple-800" onClick={() => navigate('/billing/reports')}>
                        <TrendingUp className="h-6 w-6" />
                        Voir Rapports
                    </Button>
                </div>

                {/* Recent Invoices */}
                <Card>
                    <CardHeader className="flex flex-row items-center justify-between">
                        <CardTitle className="flex items-center gap-2">
                            <Receipt className="h-5 w-5 text-primary" />
                            Factures Récentes
                        </CardTitle>
                        <Button variant="outline" size="sm" onClick={() => navigate('/billing/invoices')}>
                            Voir Tout
                            <ArrowRight className="ml-2 h-4 w-4" />
                        </Button>
                    </CardHeader>
                    <CardContent>
                        <div className="space-y-3">
                            {recentInvoices.length === 0 ? (
                                <p className="text-center text-muted-foreground py-4">Aucune facture récente.</p>
                            ) : (
                                recentInvoices.map((invoice) => (
                                    <div key={invoice.id} className="flex items-center justify-between p-4 rounded-lg bg-muted/50 hover:bg-muted transition-colors">
                                        <div className="flex items-center gap-4">
                                            <div className={`w-10 h-10 rounded-full flex items-center justify-center ${invoice.status === "paid"
                                                ? "bg-green-500/10"
                                                : invoice.status === "overdue"
                                                    ? "bg-red-500/10"
                                                    : "bg-amber-500/10"
                                                }`}>
                                                <Receipt className={`h-5 w-5 ${invoice.status === "paid"
                                                    ? "text-green-600"
                                                    : invoice.status === "overdue"
                                                        ? "text-red-600"
                                                        : "text-amber-600"
                                                    }`} />
                                            </div>
                                            <div>
                                                <p className="font-medium">{invoice.patient_name || "Patient"}</p>
                                                <p className="text-sm text-muted-foreground">
                                                    {invoice.invoice_number || invoice.id}
                                                </p>
                                            </div>
                                        </div>
                                        <div className="flex items-center gap-3">
                                            <div className="text-right">
                                                <p className="font-bold">{(invoice.total_amount || 0).toLocaleString()} HTG</p>
                                                {(invoice.balance_due || 0) > 0 && (
                                                    <p className="text-xs text-muted-foreground">Solde: {(invoice.balance_due || 0).toLocaleString()} HTG</p>
                                                )}
                                            </div>
                                            <Badge variant="outline" className={
                                                invoice.status === "paid"
                                                    ? "bg-green-500/10 text-green-700 border-green-500/20"
                                                    : invoice.status === "overdue"
                                                        ? "bg-red-500/10 text-red-700 border-red-500/20"
                                                        : invoice.status === "partial"
                                                            ? "bg-amber-500/10 text-amber-700 border-amber-500/20"
                                                            : "bg-blue-500/10 text-blue-700 border-blue-500/20"
                                            }>
                                                {invoice.status === "paid" ? "Payée" :
                                                    invoice.status === "overdue" ? "Impayée" :
                                                        invoice.status === "partial" ? "Partielle" : "En Attente"}
                                            </Badge>
                                        </div>
                                    </div>
                                ))
                            )}
                        </div>
                    </CardContent>
                </Card>
            </div>
        </BlurFade>
    );
}
