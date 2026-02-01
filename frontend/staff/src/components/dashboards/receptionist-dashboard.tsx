import { useState, useEffect } from "react";
import { Calendar, Users, UserPlus, Phone, Clock, ArrowRight, CheckCircle2, XCircle, Loader2 } from "lucide-react";
import { BlurFade } from "@/components/ui/blur-fade";
import { NumberTicker } from "@/components/ui/number-ticker";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { getAppointments, checkInAppointment } from "@/services/appointments";
import type { Appointment } from "@/services/appointments";
import { toast } from "sonner";
import { format } from "date-fns";

export function ReceptionistDashboard() {
    const [appointments, setAppointments] = useState<Appointment[]>([]);
    const [loading, setLoading] = useState(true);
    const [processingId, setProcessingId] = useState<string | null>(null);

    const loadAppointments = async () => {
        try {
            setLoading(true);
            const today = new Date();
            const startDate = new Date(today.setHours(0, 0, 0, 0)).toISOString();
            const endDate = new Date(today.setHours(23, 59, 59, 999)).toISOString();

            const data = await getAppointments({ start_date: startDate, end_date: endDate });
            setAppointments(Array.isArray(data) ? data : []);
        } catch (error) {
            console.error("Failed to load appointments", error);
            toast.error("Erreur lors du chargement des rendez-vous");
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        loadAppointments();
    }, []);

    const handleCheckIn = async (id: string) => {
        try {
            setProcessingId(id);
            await checkInAppointment(id);
            toast.success("Patient enregistré avec succès");
            await loadAppointments(); // Refresh list
        } catch (error) {
            toast.error("Erreur lors de l'enregistrement");
        } finally {
            setProcessingId(null);
        }
    };

    if (loading) {
        return <div className="p-8 flex justify-center text-muted-foreground"><Loader2 className="animate-spin h-8 w-8" /></div>;
    }

    const todayAppointmentsCount = appointments.length;
    const checkedInCount = appointments.filter(a => a.status === "checked_in" || a.status === "in_progress" || a.status === "completed").length;
    const waitingCount = appointments.filter(a => a.status === "scheduled" || a.status === "confirmed").length;
    const noShowsCount = appointments.filter(a => a.status === "cancelled" || a.status === "no_show").length;

    const upcomingAppointments = appointments
        .filter(a => a.status === "scheduled" || a.status === "confirmed")
        .sort((a, b) => new Date(a.start_time).getTime() - new Date(b.start_time).getTime())
        .slice(0, 5);

    const recentCheckIns = appointments
        .filter(a => a.status === "checked_in")
        .slice(0, 5);

    return (
        <BlurFade delay={0.1} inView>
            <div className="space-y-6">
                {/* Quick Stats */}
                <div className="grid gap-4 md:grid-cols-4">
                    <Card className="bg-gradient-to-br from-blue-500/10 to-blue-600/5 border-blue-500/20">
                        <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                            <CardTitle className="text-sm font-medium">RDV Aujourd'hui</CardTitle>
                            <Calendar className="h-4 w-4 text-blue-500" />
                        </CardHeader>
                        <CardContent>
                            <div className="text-2xl font-bold">
                                <NumberTicker value={todayAppointmentsCount} />
                            </div>
                            <p className="text-xs text-muted-foreground">total programmés</p>
                        </CardContent>
                    </Card>

                    <Card className="bg-gradient-to-br from-green-500/10 to-green-600/5 border-green-500/20">
                        <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                            <CardTitle className="text-sm font-medium">Enregistrés</CardTitle>
                            <CheckCircle2 className="h-4 w-4 text-green-500" />
                        </CardHeader>
                        <CardContent>
                            <div className="text-2xl font-bold">
                                <NumberTicker value={checkedInCount} />
                            </div>
                            <p className="text-xs text-muted-foreground">patients arrivés</p>
                        </CardContent>
                    </Card>

                    <Card className="bg-gradient-to-br from-amber-500/10 to-amber-600/5 border-amber-500/20">
                        <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                            <CardTitle className="text-sm font-medium">À Venir</CardTitle>
                            <Clock className="h-4 w-4 text-amber-500" />
                        </CardHeader>
                        <CardContent>
                            <div className="text-2xl font-bold">
                                <NumberTicker value={waitingCount} />
                            </div>
                            <p className="text-xs text-muted-foreground">restants</p>
                        </CardContent>
                    </Card>

                    <Card className="bg-gradient-to-br from-red-500/10 to-red-600/5 border-red-500/20">
                        <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                            <CardTitle className="text-sm font-medium">Absences/Annulés</CardTitle>
                            <XCircle className="h-4 w-4 text-red-500" />
                        </CardHeader>
                        <CardContent>
                            <div className="text-2xl font-bold">
                                <NumberTicker value={noShowsCount} />
                            </div>
                            <p className="text-xs text-muted-foreground">non présentés</p>
                        </CardContent>
                    </Card>
                </div>

                {/* Quick Actions */}
                <div className="grid gap-4 md:grid-cols-3">
                    <Button className="h-24 text-lg gap-3 bg-gradient-to-r from-blue-600 to-blue-700 hover:from-blue-700 hover:to-blue-800">
                        <UserPlus className="h-6 w-6" />
                        Nouveau Patient
                    </Button>
                    <Button className="h-24 text-lg gap-3 bg-gradient-to-r from-green-600 to-green-700 hover:from-green-700 hover:to-green-800">
                        <Calendar className="h-6 w-6" />
                        Nouveau RDV
                    </Button>
                    <Button className="h-24 text-lg gap-3 bg-gradient-to-r from-amber-600 to-amber-700 hover:from-amber-700 hover:to-amber-800">
                        <Phone className="h-6 w-6" />
                        Appeler Patient
                    </Button>
                </div>

                <div className="grid gap-6 md:grid-cols-2">
                    {/* Upcoming Appointments */}
                    <Card>
                        <CardHeader className="flex flex-row items-center justify-between">
                            <CardTitle className="flex items-center gap-2">
                                <Calendar className="h-5 w-5 text-primary" />
                                Prochains Rendez-vous
                            </CardTitle>
                            <Button variant="outline" size="sm">
                                Voir Tout
                                <ArrowRight className="ml-2 h-4 w-4" />
                            </Button>
                        </CardHeader>
                        <CardContent>
                            <div className="space-y-3">
                                {upcomingAppointments.length === 0 ? (
                                    <p className="text-center text-muted-foreground py-4">Aucun patient en attente.</p>
                                ) : (
                                    upcomingAppointments.map((apt) => (
                                        <div key={apt.id} className="flex items-center justify-between p-3 rounded-lg bg-muted/50 hover:bg-muted transition-colors">
                                            <div className="flex items-center gap-3">
                                                <div className="w-10 h-10 rounded-full bg-primary/10 flex items-center justify-center">
                                                    <Users className="h-5 w-5 text-primary" />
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
                                                <Button size="sm" onClick={() => handleCheckIn(apt.id)} disabled={processingId === apt.id}>
                                                    {processingId === apt.id ? <Loader2 className="h-4 w-4 animate-spin" /> : "Check-in"}
                                                </Button>
                                            </div>
                                        </div>
                                    ))
                                )}
                            </div>
                        </CardContent>
                    </Card>

                    {/* Recent Check-ins */}
                    <Card>
                        <CardHeader className="flex flex-row items-center justify-between">
                            <CardTitle className="flex items-center gap-2">
                                <CheckCircle2 className="h-5 w-5 text-green-500" />
                                Enregistrements Récents
                            </CardTitle>
                        </CardHeader>
                        <CardContent>
                            <div className="space-y-3">
                                {recentCheckIns.length === 0 ? (
                                    <p className="text-center text-muted-foreground py-4">Aucun enregistrement récent.</p>
                                ) : (
                                    recentCheckIns.map((apt) => (
                                        <div key={apt.id} className="flex items-center justify-between p-3 rounded-lg bg-muted/50">
                                            <div className="flex items-center gap-3">
                                                <div className="w-10 h-10 rounded-full bg-green-500/10 flex items-center justify-center">
                                                    <CheckCircle2 className="h-5 w-5 text-green-600" />
                                                </div>
                                                <div>
                                                    <p className="font-medium">{apt.patient_name || "Patient"}</p>
                                                    <p className="text-sm text-muted-foreground">RDV: {format(new Date(apt.start_time), "HH:mm")}</p>
                                                </div>
                                            </div>
                                            <Badge variant="outline" className="bg-green-500/10 text-green-700 border-green-500/20">
                                                Enregistré
                                            </Badge>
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
