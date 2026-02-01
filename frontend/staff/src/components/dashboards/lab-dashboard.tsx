import { useState, useEffect } from "react";
import { FlaskConical, Clock, AlertCircle, CheckCircle2, ArrowRight, Microscope, Loader2 } from "lucide-react";
import { BlurFade } from "@/components/ui/blur-fade";
import { NumberTicker } from "@/components/ui/number-ticker";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";
import { getLabOrders } from "@/services/lab";
import type { LabOrder } from "@/services/lab";
import { toast } from "sonner";
import { useNavigate } from "react-router-dom";

export function LabDashboard() {
    const [orders, setOrders] = useState<LabOrder[]>([]);
    const [loading, setLoading] = useState(true);
    const navigate = useNavigate();

    useEffect(() => {
        const fetchOrders = async () => {
            try {
                setLoading(true);
                const data = await getLabOrders();
                setOrders(Array.isArray(data) ? data : []);
            } catch (error) {
                console.error("Failed to load lab orders", error);
                toast.error("Erreur lors du chargement des analyses");
            } finally {
                setLoading(false);
            }
        };

        fetchOrders();
    }, []);

    if (loading) {
        return <div className="p-8 flex justify-center text-muted-foreground"><Loader2 className="animate-spin h-8 w-8" /></div>;
    }

    const labStats = {
        pendingTests: orders.filter(o => o.status === "pending").length,
        inProgress: orders.filter(o => o.status === "in_progress").length,
        completedToday: orders.filter(o => o.status === "completed").length,
        urgentTests: orders.filter(o => o.priority === "urgent" && o.status !== "completed").length,
    };

    const pendingOrders = orders
        .filter(o => o.status === "pending" || o.status === "in_progress")
        .slice(0, 5);

    const totalPending = labStats.pendingTests + labStats.inProgress;
    const totalToday = totalPending + labStats.completedToday;
    const progressPercent = totalToday > 0 ? Math.round((labStats.completedToday / totalToday) * 100) : 0;

    return (
        <BlurFade delay={0.1} inView>
            <div className="space-y-6">
                {/* Quick Stats */}
                <div className="grid gap-4 md:grid-cols-4">
                    <Card className="bg-gradient-to-br from-blue-500/10 to-blue-600/5 border-blue-500/20">
                        <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                            <CardTitle className="text-sm font-medium">En Attente</CardTitle>
                            <Clock className="h-4 w-4 text-blue-500" />
                        </CardHeader>
                        <CardContent>
                            <div className="text-2xl font-bold">
                                <NumberTicker value={labStats.pendingTests} />
                            </div>
                            <p className="text-xs text-muted-foreground">tests à traiter</p>
                        </CardContent>
                    </Card>

                    <Card className="bg-gradient-to-br from-amber-500/10 to-amber-600/5 border-amber-500/20">
                        <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                            <CardTitle className="text-sm font-medium">En Cours</CardTitle>
                            <FlaskConical className="h-4 w-4 text-amber-500" />
                        </CardHeader>
                        <CardContent>
                            <div className="text-2xl font-bold">
                                <NumberTicker value={labStats.inProgress} />
                            </div>
                            <p className="text-xs text-muted-foreground">analyses</p>
                        </CardContent>
                    </Card>

                    <Card className="bg-gradient-to-br from-green-500/10 to-green-600/5 border-green-500/20">
                        <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                            <CardTitle className="text-sm font-medium">Complétés</CardTitle>
                            <CheckCircle2 className="h-4 w-4 text-green-500" />
                        </CardHeader>
                        <CardContent>
                            <div className="text-2xl font-bold">
                                <NumberTicker value={labStats.completedToday} />
                            </div>
                            <Progress value={progressPercent} className="h-2 mt-2" />
                        </CardContent>
                    </Card>

                    <Card className="bg-gradient-to-br from-red-500/10 to-red-600/5 border-red-500/20">
                        <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                            <CardTitle className="text-sm font-medium">Urgent</CardTitle>
                            <AlertCircle className="h-4 w-4 text-red-500" />
                        </CardHeader>
                        <CardContent>
                            <div className="text-2xl font-bold">
                                <NumberTicker value={labStats.urgentTests} />
                            </div>
                            <p className="text-xs text-muted-foreground">prioritaires</p>
                        </CardContent>
                    </Card>
                </div>

                {/* Pending Lab Orders */}
                <Card>
                    <CardHeader className="flex flex-row items-center justify-between">
                        <CardTitle className="flex items-center gap-2">
                            <Microscope className="h-5 w-5 text-primary" />
                            Demandes de Laboratoire
                        </CardTitle>
                        <Button variant="outline" size="sm" onClick={() => navigate('/lab/orders')}>
                            Voir Tout
                            <ArrowRight className="ml-2 h-4 w-4" />
                        </Button>
                    </CardHeader>
                    <CardContent>
                        <div className="space-y-3">
                            {pendingOrders.length === 0 ? (
                                <p className="text-center text-muted-foreground py-4">Aucune demande en attente.</p>
                            ) : (
                                pendingOrders.map((order) => (
                                    <div key={order.id} className="flex items-center justify-between p-4 rounded-lg bg-muted/50 hover:bg-muted transition-colors">
                                        <div className="flex items-center gap-4">
                                            <div className={`w-12 h-12 rounded-full flex items-center justify-center ${order.priority === "urgent"
                                                ? "bg-red-500/10"
                                                : "bg-primary/10"
                                                }`}>
                                                <FlaskConical className={`h-6 w-6 ${order.priority === "urgent"
                                                    ? "text-red-600"
                                                    : "text-primary"
                                                    }`} />
                                            </div>
                                            <div>
                                                <p className="font-medium">{order.patient_name || "Patient"}</p>
                                                <p className="text-sm text-muted-foreground">
                                                    {order.tests ? order.tests.map((t) => t.name).join(", ") : "Tests"}
                                                </p>
                                                <p className="text-xs text-muted-foreground mt-1">
                                                    {order.ordering_provider_name ? `Prescrit par: ${order.ordering_provider_name}` : ""}
                                                </p>
                                            </div>
                                        </div>
                                        <div className="flex items-center gap-3">
                                            <div className="flex flex-col items-end gap-1">
                                                <Badge variant="outline" className={
                                                    order.priority === "urgent"
                                                        ? "bg-red-500/10 text-red-700 border-red-500/20"
                                                        : order.status === "in_progress"
                                                            ? "bg-amber-500/10 text-amber-700 border-amber-500/20"
                                                            : "bg-blue-500/10 text-blue-700 border-blue-500/20"
                                                }>
                                                    {order.priority === "urgent" && <AlertCircle className="h-3 w-3 mr-1" />}
                                                    {order.priority === "urgent" ? "Urgent" : order.status === "in_progress" ? "En Cours" : "En Attente"}
                                                </Badge>
                                            </div>
                                            <Button size="sm" variant={order.status === "in_progress" ? "default" : "outline"} onClick={() => navigate(`/lab/orders/${order.id}`)}>
                                                {order.status === "in_progress" ? "Résultats" : "Commencer"}
                                            </Button>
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
