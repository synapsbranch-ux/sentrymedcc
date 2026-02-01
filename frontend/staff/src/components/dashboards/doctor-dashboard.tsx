import { useState, useEffect } from "react";
import {
    Calendar,
    Activity,
    Clock,
    ArrowRight,
    Stethoscope
} from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { toast } from "sonner";
import { format } from "date-fns";
import { fr } from "date-fns/locale";
import { NumberTicker } from "@/components/ui/number-ticker";
import { BlurFade } from "@/components/ui/blur-fade";

import { getAppointments } from "@/services/appointments";
import type { Appointment } from "@/services/appointments";
import { getEncounters } from "@/services/encounters";
import type { Encounter } from "@/services/encounters";

export function DoctorDashboard() {
    const [appointments, setAppointments] = useState<Appointment[]>([]);
    const [encounters, setEncounters] = useState<Encounter[]>([]);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        const fetchDashboardData = async () => {
            try {
                setLoading(true);
                const today = new Date();
                const startDate = new Date(today.setHours(0, 0, 0, 0)).toISOString();
                const endDate = new Date(today.setHours(23, 59, 59, 999)).toISOString();

                const [aptsData, encsData] = await Promise.all([
                    getAppointments({ start_date: startDate, end_date: endDate }),
                    getEncounters({ limit: 5 })
                ]);

                setAppointments(Array.isArray(aptsData) ? aptsData : []);
                setEncounters(Array.isArray(encsData) ? encsData : []);
            } catch (error) {
                console.error("Failed to load dashboard data", error);
                toast.error("Erreur lors du chargement du tableau de bord");
            } finally {
                setLoading(false);
            }
        };

        fetchDashboardData();
    }, []);

    const getStatusColor = (status: string) => {
        switch (status.toLowerCase()) {
            case "completed": return "bg-green-100 text-green-700";
            case "in_progress": return "bg-blue-100 text-blue-700";
            case "scheduled": return "bg-purple-100 text-purple-700";
            case "confirmed": return "bg-blue-100 text-blue-700";
            case "checked_in": return "bg-yellow-100 text-yellow-700";
            case "cancelled": return "bg-red-100 text-red-700";
            default: return "bg-gray-100 text-gray-700";
        }
    };

    if (loading) {
        return <div className="p-8 flex justify-center text-muted-foreground">Chargement des données...</div>;
    }

    const completedApts = appointments.filter(a => a.status === 'completed').length;
    const inProgressApts = appointments.filter(a => a.status === 'in_progress').length;
    const waitingApts = appointments.filter(a => a.status === 'checked_in' || a.status === 'confirmed').length;

    return (
        <BlurFade delay={0.1} inView>
            <div className="flex-1 space-y-4 p-4 md:p-8 pt-6">
                <div className="flex items-center justify-between space-y-2">
                    <h2 className="text-3xl font-bold tracking-tight">Tableau de Bord Médecin</h2>
                    <div className="flex items-center space-x-2">
                        <Button>
                            <Calendar className="mr-2 h-4 w-4" />
                            Gérer mon Agenda
                        </Button>
                    </div>
                </div>

                <div className="space-y-6">
                    {/* Quick Stats */}
                    <div className="grid gap-4 md:grid-cols-4">
                        <Card className="bg-gradient-to-br from-blue-500/10 to-blue-600/5 border-blue-500/20">
                            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                                <CardTitle className="text-sm font-medium">Total Aujourd'hui</CardTitle>
                                <Calendar className="h-4 w-4 text-blue-500" />
                            </CardHeader>
                            <CardContent>
                                <div className="text-2xl font-bold">
                                    <NumberTicker value={appointments.length} />
                                </div>
                                <p className="text-xs text-muted-foreground">rendez-vous</p>
                            </CardContent>
                        </Card>

                        <Card className="bg-gradient-to-br from-green-500/10 to-green-600/5 border-green-500/20">
                            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                                <CardTitle className="text-sm font-medium">Terminés</CardTitle>
                                <Activity className="h-4 w-4 text-green-500" />
                            </CardHeader>
                            <CardContent>
                                <div className="text-2xl font-bold">
                                    <NumberTicker value={completedApts} />
                                </div>
                                <p className="text-xs text-muted-foreground">consultations</p>
                            </CardContent>
                        </Card>

                        <Card className="bg-gradient-to-br from-amber-500/10 to-amber-600/5 border-amber-500/20">
                            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                                <CardTitle className="text-sm font-medium">En Cours</CardTitle>
                                <Stethoscope className="h-4 w-4 text-amber-500" />
                            </CardHeader>
                            <CardContent>
                                <div className="text-2xl font-bold">
                                    <NumberTicker value={inProgressApts} />
                                </div>
                                <p className="text-xs text-muted-foreground">actif</p>
                            </CardContent>
                        </Card>

                        <Card className="bg-gradient-to-br from-purple-500/10 to-purple-600/5 border-purple-500/20">
                            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                                <CardTitle className="text-sm font-medium">En Attente</CardTitle>
                                <Clock className="h-4 w-4 text-purple-500" />
                            </CardHeader>
                            <CardContent>
                                <div className="text-2xl font-bold">
                                    <NumberTicker value={waitingApts} />
                                </div>
                                <p className="text-xs text-muted-foreground">patients</p>
                            </CardContent>
                        </Card>
                    </div>

                    <Tabs defaultValue="appointments" className="space-y-4">
                        <TabsList>
                            <TabsTrigger value="appointments">Rendez-vous du jour</TabsTrigger>
                            <TabsTrigger value="overview">Vue d'ensemble</TabsTrigger>
                        </TabsList>

                        <TabsContent value="appointments" className="space-y-4">
                            <Card className="col-span-4">
                                <CardHeader>
                                    <CardTitle>Agenda du Jour</CardTitle>
                                    <CardDescription>
                                        Vous avez {appointments.length} patients à voir aujourd'hui.
                                    </CardDescription>
                                </CardHeader>
                                <CardContent>
                                    <div className="space-y-4">
                                        {appointments.length === 0 ? (
                                            <p className="text-muted-foreground text-center py-4">Aucun rendez-vous aujourd'hui.</p>
                                        ) : (
                                            appointments.map((apt) => (
                                                <div key={apt.id} className="flex items-center justify-between p-4 border rounded-lg bg-card hover:bg-muted/50 transition-colors">
                                                    <div className="flex items-center gap-4">
                                                        <Avatar className="h-9 w-9">
                                                            <AvatarFallback className="bg-primary/10 text-primary font-bold">
                                                                {apt.patient_name?.substring(0, 2).toUpperCase() || "PT"}
                                                            </AvatarFallback>
                                                        </Avatar>
                                                        <div className="space-y-1">
                                                            <p className="text-sm font-medium leading-none">{apt.patient_name}</p>
                                                            <div className="flex items-center gap-2 text-sm text-muted-foreground">
                                                                <Clock className="h-3 w-3" />
                                                                {format(new Date(apt.start_time), "HH:mm")} - {apt.reason}
                                                            </div>
                                                        </div>
                                                    </div>
                                                    <div className="flex items-center gap-4">
                                                        <Badge className={getStatusColor(apt.status)} variant="secondary">
                                                            {apt.status}
                                                        </Badge>
                                                        <Button variant="ghost" size="icon">
                                                            <ArrowRight className="h-4 w-4" />
                                                        </Button>
                                                    </div>
                                                </div>
                                            ))
                                        )}
                                    </div>
                                </CardContent>
                            </Card>
                        </TabsContent>

                        <TabsContent value="overview">
                            <Card className="col-span-3">
                                <CardHeader>
                                    <CardTitle>Activité Récente</CardTitle>
                                    <CardDescription>
                                        Dernières consultations et mises à jour.
                                    </CardDescription>
                                </CardHeader>
                                <CardContent>
                                    <div className="space-y-8">
                                        {encounters.map((encounter) => (
                                            <div key={encounter.id} className="flex items-center">
                                                <div className="space-y-1">
                                                    <p className="text-sm font-medium leading-none">Consultation {encounter.id.substring(0, 8)}</p>
                                                    <p className="text-xs text-muted-foreground">
                                                        {format(new Date(encounter.created_at), "dd MMM HH:mm", { locale: fr })}
                                                    </p>
                                                </div>
                                                <div className="ml-auto text-xs text-muted-foreground">
                                                    {encounter.status}
                                                </div>
                                            </div>
                                        ))}
                                    </div>
                                </CardContent>
                            </Card>
                        </TabsContent>
                    </Tabs>
                </div>
            </div>
        </BlurFade>
    );
}
