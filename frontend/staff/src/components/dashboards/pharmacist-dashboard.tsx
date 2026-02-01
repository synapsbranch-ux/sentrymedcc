import { useState, useEffect } from "react";
import { Pill, AlertTriangle, Clock, ArrowRight, PackageCheck, TrendingDown, Package, Loader2 } from "lucide-react";
import { BlurFade } from "@/components/ui/blur-fade";
import { NumberTicker } from "@/components/ui/number-ticker";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";
import { getPrescriptions } from "@/services/prescriptions";
import type { Prescription } from "@/services/prescriptions";
import { getInventory } from "@/services/inventory";
import type { InventoryItem } from "@/services/inventory";
import { toast } from "sonner";
import { useNavigate } from "react-router-dom";

export function PharmacistDashboard() {
    const [pendingRx, setPendingRx] = useState<Prescription[]>([]);
    const [lowStockItems, setLowStockItems] = useState<InventoryItem[]>([]);
    const [loading, setLoading] = useState(true);
    const navigate = useNavigate();

    useEffect(() => {
        const fetchData = async () => {
            try {
                setLoading(true);
                // In a real app, we would pass status='pending'
                const allRx = await getPrescriptions({});
                // Filter client-side if API doesn't support status filter yet, or use what's returned
                const pending = allRx.filter((rx) => rx.status === 'draft' || rx.status === 'signed'); // 'signed' means ready for pharmacy
                setPendingRx(pending);

                const inventoryData = await getInventory();
                // Inventory service returns InventoryItem[] based on my update
                const items = Array.isArray(inventoryData) ? inventoryData : [];
                const lowStock = items.filter((i) => i.stock_level_total <= (i.min_stock_level || 10));
                setLowStockItems(lowStock);

            } catch (error) {
                console.error("Failed to load pharmacy dashboard data", error);
                toast.error("Erreur lors du chargement des données pharmacie");
            } finally {
                setLoading(false);
            }
        };

        fetchData();
    }, []);

    if (loading) {
        return <div className="p-8 flex justify-center text-muted-foreground"><Loader2 className="animate-spin h-8 w-8" /></div>;
    }

    const pharmacyStats = {
        pendingDispensing: pendingRx.length,
        dispensedToday: 0, // Would need another API call or filter
        lowStockItems: lowStockItems.length,
        expiringItems: 0, // Placeholder
    };

    return (
        <BlurFade delay={0.1} inView>
            <div className="space-y-6">
                {/* Quick Stats */}
                <div className="grid gap-4 md:grid-cols-4">
                    <Card className="bg-gradient-to-br from-blue-500/10 to-blue-600/5 border-blue-500/20">
                        <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                            <CardTitle className="text-sm font-medium">À Dispenser</CardTitle>
                            <Pill className="h-4 w-4 text-blue-500" />
                        </CardHeader>
                        <CardContent>
                            <div className="text-2xl font-bold">
                                <NumberTicker value={pharmacyStats.pendingDispensing} />
                            </div>
                            <p className="text-xs text-muted-foreground">ordonnances en attente</p>
                        </CardContent>
                    </Card>

                    <Card className="bg-gradient-to-br from-green-500/10 to-green-600/5 border-green-500/20">
                        <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                            <CardTitle className="text-sm font-medium">Dispensés</CardTitle>
                            <PackageCheck className="h-4 w-4 text-green-500" />
                        </CardHeader>
                        <CardContent>
                            <div className="text-2xl font-bold">
                                <NumberTicker value={pharmacyStats.dispensedToday} />
                            </div>
                            <p className="text-xs text-muted-foreground">aujourd'hui</p>
                        </CardContent>
                    </Card>

                    <Card className="bg-gradient-to-br from-amber-500/10 to-amber-600/5 border-amber-500/20">
                        <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                            <CardTitle className="text-sm font-medium">Stock Faible</CardTitle>
                            <TrendingDown className="h-4 w-4 text-amber-500" />
                        </CardHeader>
                        <CardContent>
                            <div className="text-2xl font-bold">
                                <NumberTicker value={pharmacyStats.lowStockItems} />
                            </div>
                            <p className="text-xs text-muted-foreground">produits</p>
                        </CardContent>
                    </Card>

                    <Card className="bg-gradient-to-br from-red-500/10 to-red-600/5 border-red-500/20">
                        <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                            <CardTitle className="text-sm font-medium">Expiration</CardTitle>
                            <AlertTriangle className="h-4 w-4 text-red-500" />
                        </CardHeader>
                        <CardContent>
                            <div className="text-2xl font-bold">
                                <NumberTicker value={pharmacyStats.expiringItems} />
                            </div>
                            <p className="text-xs text-muted-foreground">dans 30 jours</p>
                        </CardContent>
                    </Card>
                </div>

                <div className="grid gap-6 md:grid-cols-2">
                    {/* Pending Prescriptions */}
                    <Card>
                        <CardHeader className="flex flex-row items-center justify-between">
                            <CardTitle className="flex items-center gap-2">
                                <Pill className="h-5 w-5 text-primary" />
                                Ordonnances à Dispenser
                            </CardTitle>
                            <Button variant="outline" size="sm" onClick={() => navigate('/pharmacy/queue')}>
                                Voir Tout
                                <ArrowRight className="ml-2 h-4 w-4" />
                            </Button>
                        </CardHeader>
                        <CardContent>
                            <div className="space-y-3">
                                {pendingRx.length === 0 ? (
                                    <p className="text-center text-muted-foreground py-4">Aucune ordonnance en attente.</p>
                                ) : (
                                    pendingRx.slice(0, 5).map((rx) => (
                                        <div key={rx.id} className="flex items-center justify-between p-3 rounded-lg bg-muted/50 hover:bg-muted transition-colors">
                                            <div className="flex items-center gap-3">
                                                <div className="w-10 h-10 rounded-full bg-primary/10 flex items-center justify-center">
                                                    <Pill className="h-5 w-5 text-primary" />
                                                </div>
                                                <div>
                                                    <p className="font-medium">{rx.patient_name || "Patient Inconnu"}</p>
                                                    <p className="text-sm text-muted-foreground">
                                                        {rx.items?.length || 0} médicaments
                                                    </p>
                                                </div>
                                            </div>
                                            <div className="flex items-center gap-2">
                                                <Badge variant="outline" className="bg-amber-500/10 text-amber-700 border-amber-500/20">
                                                    <Clock className="h-3 w-3 mr-1" />
                                                    En attente
                                                </Badge>
                                                <Button size="sm" onClick={() => navigate(`/pharmacy/dispense/${rx.id}`)}>
                                                    Dispenser
                                                </Button>
                                            </div>
                                        </div>
                                    ))
                                )}
                            </div>
                        </CardContent>
                    </Card>

                    {/* Low Stock Alerts */}
                    <Card>
                        <CardHeader className="flex flex-row items-center justify-between">
                            <CardTitle className="flex items-center gap-2">
                                <AlertTriangle className="h-5 w-5 text-amber-500" />
                                Alertes Stock Faible
                            </CardTitle>
                            <Button variant="outline" size="sm" onClick={() => navigate('/services/inventory')}>
                                Voir Inventaire
                                <ArrowRight className="ml-2 h-4 w-4" />
                            </Button>
                        </CardHeader>
                        <CardContent>
                            <div className="space-y-4">
                                {lowStockItems.length === 0 ? (
                                    <p className="text-center text-muted-foreground py-4">Aucune alerte de stock.</p>
                                ) : (
                                    lowStockItems.slice(0, 5).map((item) => {
                                        const reorder = item.min_stock_level || 10;
                                        const percentage = Math.min(100, Math.round((item.stock_level_total / reorder) * 100));

                                        return (
                                            <div key={item.id} className="space-y-2">
                                                <div className="flex items-center justify-between">
                                                    <div className="flex items-center gap-3">
                                                        <Package className="h-4 w-4 text-amber-500" />
                                                        <span className="font-medium">{item.name}</span>
                                                    </div>
                                                    <Badge variant="outline" className={
                                                        percentage < 50
                                                            ? "bg-red-500/10 text-red-700 border-red-500/20"
                                                            : "bg-amber-500/10 text-amber-700 border-amber-500/20"
                                                    }>
                                                        {item.stock_level_total} / {reorder}
                                                    </Badge>
                                                </div>
                                                <Progress
                                                    value={percentage}
                                                    className={`h-2 ${percentage < 50 ? '[&>div]:bg-red-500' : '[&>div]:bg-amber-500'}`}
                                                />
                                            </div>
                                        );
                                    })
                                )}
                            </div>
                        </CardContent>
                    </Card>
                </div>
            </div>
        </BlurFade>
    );
}
