import { useState, useEffect } from "react";
import { Users, Activity, Thermometer, ClipboardCheck, Pill, Clock, ArrowRight, Loader2 } from "lucide-react";
import { BlurFade } from "@/components/ui/blur-fade";
import { NumberTicker } from "@/components/ui/number-ticker";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";
import { getAppointments } from "@/services/appointments";
import type { Appointment } from "@/services/appointments";
import { getEncounters } from "@/services/encounters";
import type { Encounter } from "@/services/encounters";
import { toast } from "sonner";
import { format } from "date-fns";

export function NurseDashboard() {
    const [appointments, setAppointments] = useState<Appointment[]>([]);
    const [encounters, setEncounters] = useState<Encounter[]>([]);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        const fetchData = async () => {
            try {
                setLoading(true);
                const today = new Date();
                const startDate = new Date(today.setHours(0, 0, 0, 0)).toISOString();
                const endDate = new Date(today.setHours(23, 59, 59, 999)).toISOString();

                const [aptData, encData] = await Promise.all([
                    getAppointments({ start_date: startDate, end_date: endDate }),
                    getEncounters({ limit: 5 })
                ]);

                setAppointments(Array.isArray(aptData) ? aptData : []);
                setEncounters(Array.isArray(encData) ? encData : []);
            } catch (error) {
                console.error("Failed to load nurse dashboard data", error);
                toast.error("Erreur lors du chargement du tableau de bord");
            } finally {
                setLoading(false);
            }
        };

        fetchData();
    }, []);

    if (loading) {
        return <div className="p-8 flex justify-center text-muted-foreground"><Loader2 className="animate-spin h-8 w-8" /></div>;
    }

    const patientsInQueueCount = appointments.filter(a => a.status === "checked_in").length;
    const vitalsCompletedCount = encounters.length;
    const vitalsPendingCount = patientsInQueueCount; // Assuming checked-in need vitals

    const vitalsProgress = vitalsPendingCount + vitalsCompletedCount > 0
        ? Math.round((vitalsCompletedCount / (vitalsCompletedCount + vitalsPendingCount)) * 100)
        : 0;

    const upcomingVitals = appointments
        .filter(a => a.status === "checked_in")
        .sort((a, b) => new Date(a.start_time).getTime() - new Date(b.start_time).getTime())
        .slice(0, 5);

    // Using encounters as a proxy for "Medication/Treatment" tasks for now
    const activeTasks = encounters.slice(0, 5);

    return (
        <BlurFade delay={0.1} inView>
            <div className="space-y-6">
                {/* Quick Stats */}
                <div className="grid gap-4 md:grid-cols-4">
                    <Card className="bg-gradient-to-br from-blue-500/10 to-blue-600/5 border-blue-500/20">
                        <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                            <CardTitle className="text-sm font-medium">File d'Attente</CardTitle>
                            <Users className="h-4 w-4 text-blue-500" />
                        </CardHeader>
                        <CardContent>
                            <div className="text-2xl font-bold">
                                <NumberTicker value={patientsInQueueCount} />
                            </div>
                            <p className="text-xs text-muted-foreground">patients</p>
                        </CardContent>
                    </Card>

                    <Card className="bg-gradient-to-br from-green-500/10 to-green-600/5 border-green-500/20">
                        <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                            <CardTitle className="text-sm font-medium">Signes Vitaux / Consultations</CardTitle>
                            <Thermometer className="h-4 w-4 text-green-500" />
                        </CardHeader>
                        <CardContent>
                            <div className="text-2xl font-bold">
                                <NumberTicker value={vitalsCompletedCount} />
                                <span className="text-muted-foreground text-sm">/{vitalsCompletedCount + vitalsPendingCount}</span>
                            </div>
                            <Progress value={vitalsProgress} className="h-2 mt-2" />
                        </CardContent>
                    </Card>

                    <Card className="bg-gradient-to-br from-amber-500/10 to-amber-600/5 border-amber-500/20">
                        <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                            <CardTitle className="text-sm font-medium">Tâches Cliniques</CardTitle>
                            <Pill className="h-4 w-4 text-amber-500" />
                        </CardHeader>
                        <CardContent>
                            <div className="text-2xl font-bold">
                                <NumberTicker value={activeTasks.length} />
                            </div>
                            <p className="text-xs text-muted-foreground">récentes</p>
                        </CardContent>
                    </Card>

                    <Card className="bg-gradient-to-br from-purple-500/10 to-purple-600/5 border-purple-500/20">
                        <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                            <CardTitle className="text-sm font-medium">Notifications</CardTitle>
                            <ClipboardCheck className="h-4 w-4 text-purple-500" />
                        </CardHeader>
                        <CardContent>
                            <div className="text-2xl font-bold">
                                <NumberTicker value={0} />
                            </div>
                            <p className="text-xs text-muted-foreground">en attente</p>
                        </CardContent>
                    </Card>
                </div>

                <div className="grid gap-6 md:grid-cols-2">
                    {/* Vitals Queue (Checked-in Patients) */}
                    <Card>
                        <CardHeader className="flex flex-row items-center justify-between">
                            <CardTitle className="flex items-center gap-2">
                                <Thermometer className="h-5 w-5 text-primary" />
                                File d'Attente (Signes Vitaux)
                            </CardTitle>
                            <Button variant="outline" size="sm">
                                Voir Tout
                                <ArrowRight className="ml-2 h-4 w-4" />
                            </Button>
                        </CardHeader>
                        <CardContent>
                            <div className="space-y-3">
                                {upcomingVitals.length === 0 ? (
                                    <p className="text-center text-muted-foreground py-4">Aucun patient en attente de signes vitaux.</p>
                                ) : (
                                    upcomingVitals.map((apt) => (
                                        <div key={apt.id} className="flex items-center justify-between p-3 rounded-lg bg-muted/50 hover:bg-muted transition-colors">
                                            <div className="flex items-center gap-3">
                                                <div className="w-10 h-10 rounded-full bg-primary/10 flex items-center justify-center">
                                                    <Activity className="h-5 w-5 text-primary" />
                                                </div>
                                                <div>
                                                    <p className="font-medium">{apt.patient_name || "Patient"}</p>
                                                    <p className="text-sm text-muted-foreground">{apt.reason || "Consultation"}</p>
                                                </div>
                                            </div>
                                            <div className="flex items-center gap-2">
                                                <Badge variant="outline" className="bg-blue-500/10 text-blue-700 border-blue-500/20">
                                                    <Clock className="h-3 w-3 mr-1" />
                                                    {format(new Date(apt.start_time), "HH:mm")}
                                                </Badge>
                                                <Button size="sm">Prendre</Button>
                                            </div>
                                        </div>
                                    ))
                                )}
                            </div>
                        </CardContent>
                    </Card>

                    {/* Recent Encounters / Tasks */}
                    <Card>
                        <CardHeader className="flex flex-row items-center justify-between">
                            <CardTitle className="flex items-center gap-2">
                                <ClipboardCheck className="h-5 w-5 text-primary" />
                                Activité Clinique Récente
                            </CardTitle>
                            <Button variant="outline" size="sm">
                                Voir Tout
                                <ArrowRight className="ml-2 h-4 w-4" />
                            </Button>
                        </CardHeader>
                        <CardContent>
                            <div className="space-y-3">
                                {activeTasks.length === 0 ? (
                                    <p className="text-center text-muted-foreground py-4">Aucune activité récente.</p>
                                ) : (
                                    activeTasks.map((item) => (
                                        <div key={item.id} className="flex items-center justify-between p-3 rounded-lg bg-muted/50 hover:bg-muted transition-colors">
                                            <div className="flex items-center gap-3">
                                                <div className="w-10 h-10 rounded-full bg-amber-500/10 flex items-center justify-center">
                                                    <Pill className="h-5 w-5 text-amber-600" />
                                                </div>
                                                <div>
                                                    <p className="font-medium">Consultation {item.id.substring(0, 8)}</p>
                                                    <p className="text-sm text-muted-foreground">{format(new Date(item.created_at), "dd MMM HH:mm")}</p>
                                                </div>
                                            </div>
                                            <div className="flex items-center gap-2">
                                                <Badge variant="outline" className="bg-amber-500/10 text-amber-700 border-amber-500/20">
                                                    {item.status}
                                                </Badge>
                                            </div>
                                        </div>
                                    ))
                                )}
                            </div>
                        </CardContent>
                    </Card>
                </div>
            </div>
        </BlurFade>
    );
}
