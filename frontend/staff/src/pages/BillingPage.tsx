import { InvoiceList } from "@/components/billing/invoice-list";
import { BlurFade } from "@/components/ui/blur-fade";
import { Receipt, ShieldCheck, History } from "lucide-react";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";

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

                <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
                    <StatCard title="Total Facturé" value="15,420.00" sub="Ce mois" trend="+12%" />
                    <StatCard title="Total Encaissé" value="12,180.50" sub="Ce mois" trend="+8%" />
                    <StatCard title="En Attente" value="3,239.50" sub="Solde ouvert" trend="-5%" />
                    <StatCard title="Assurances" value="45" sub="Dossiers actifs" trend="+2" />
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

                    <TabsContent value="payments" className="p-12 text-center text-muted-foreground border border-dashed rounded-xl">
                        Fonctionnalité d'historique des paiements en cours de développement.
                    </TabsContent>

                    <TabsContent value="insurance" className="p-12 text-center text-muted-foreground border border-dashed rounded-xl">
                        Gestion des réclamations d'assurance en cours de développement.
                    </TabsContent>
                </Tabs>
            </div>
        </BlurFade>
    );
}

function StatCard({ title, value, sub, trend }: { title: string, value: string, sub: string, trend: string }) {
    const isPositive = trend.startsWith("+");
    return (
        <div className="rounded-xl border bg-card p-4 shadow-sm">
            <p className="text-xs font-medium text-muted-foreground uppercase tracking-wider">{title}</p>
            <div className="flex items-baseline gap-2 mt-1">
                <h3 className="text-2xl font-bold font-mono">{value}</h3>
                <span className="text-[10px] text-muted-foreground">USD</span>
            </div>
            <div className="flex justify-between items-center mt-2">
                <span className="text-[10px] text-muted-foreground">{sub}</span>
                <span className={`text-[10px] font-bold ${isPositive ? "text-green-600" : "text-red-600"}`}>
                    {trend}
                </span>
            </div>
        </div>
    );
}
