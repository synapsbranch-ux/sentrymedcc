import { useState, useEffect, useCallback } from "react";
import { format, parseISO } from "date-fns";
import { fr } from "date-fns/locale";
import {
    Calendar as CalendarIcon,
    ChevronLeft,
    ChevronRight,
    MoreVertical,
    Clock,
    User,
    Loader2
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Calendar } from "@/components/ui/calendar";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Badge } from "@/components/ui/badge";
import { Card } from "@/components/ui/card";
import { cn } from "@/lib/utils";
import { toast } from "sonner";
import { useNavigate, useParams } from "react-router-dom";
import { BlurFade } from "@/components/ui/blur-fade";
import { getAppointments, checkInAppointment } from "@/services/appointments";
import type { Appointment } from "@/services/appointments";
import { PermissionGate } from "@/components/common/PermissionGate";

export default function AgendaView() {
    const [date, setDate] = useState<Date>(new Date());
    const [filter, setFilter] = useState<string>("All");
    const [appointments, setAppointments] = useState<Appointment[]>([]);
    const [isLoading, setIsLoading] = useState(true);
    const navigate = useNavigate();
    const { slug } = useParams<{ slug: string }>();

    const fetchAppointments = useCallback(async () => {
        setIsLoading(true);
        try {
            const formattedDate = format(date, "yyyy-MM-dd");
            const data = await getAppointments({
                start_date: `${formattedDate}T00:00:00`,
                end_date: `${formattedDate}T23:59:59`
            });
            setAppointments(data);
        } catch (err) {
            toast.error("Échec du chargement de l'agenda");
        } finally {
            setIsLoading(false);
        }
    }, [date]);

    useEffect(() => {
        fetchAppointments();
    }, [fetchAppointments]);

    const handleCheckIn = async (id: string, name: string) => {
        try {
            await checkInAppointment(id);
            toast.success(`Patient ${name} enregistré avec succès`);
            fetchAppointments();
        } catch (err) {
            toast.error("Erreur lors de l'enregistrement");
        }
    };

    const getStatusColor = (status: string) => {
        switch (status.toLowerCase()) {
            case "scheduled": return "bg-slate-100 text-slate-700 border-slate-200";
            case "checked_in": return "bg-green-50 text-green-700 border-green-200";
            case "in_progress": return "bg-amber-50 text-amber-700 border-amber-200";
            case "completed": return "bg-teal-50 text-teal-700 border-teal-200";
            case "cancelled": return "bg-gray-50 text-gray-700 border-gray-200";
            case "no_show": return "bg-red-50 text-red-700 border-red-200";
            default: return "bg-slate-100";
        }
    };

    const getStatusLabel = (status: string) => {
        switch (status.toLowerCase()) {
            case "scheduled": return "Planifié";
            case "checked_in": return "Enregistré";
            case "in_progress": return "En cours";
            case "completed": return "Terminé";
            case "cancelled": return "Annulé";
            case "no_show": return "Absent";
            default: return status;
        }
    };

    const filteredAppointments = appointments.filter(app =>
        filter === "All" || app.status.toLowerCase() === filter.toLowerCase()
    ).sort((a, b) => a.start_time.localeCompare(b.start_time));

    return (
        <div className="p-8 space-y-8">
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-6">
                <div>
                    <h2 className="text-3xl font-black tracking-tighter text-slate-900">Agenda Clinique</h2>
                    <p className="text-slate-500 font-bold">Gérez vos rendez-vous et le flux quotidien.</p>
                </div>

                <div className="flex items-center gap-3">
                    <Popover>
                        <PopoverTrigger asChild>
                            <Button variant="outline" className="w-[260px] h-12 justify-start text-left font-bold border-slate-200 rounded-xl hover:bg-slate-50 shadow-sm transition-all hover:translate-y-[-1px]">
                                <CalendarIcon className="mr-3 h-5 w-5 text-primary" />
                                {format(date, "PPP", { locale: fr })}
                            </Button>
                        </PopoverTrigger>
                        <PopoverContent className="w-auto p-0 rounded-2xl border-none shadow-2xl" align="end">
                            <Calendar
                                mode="single"
                                selected={date}
                                onSelect={(d) => d && setDate(d)}
                                initialFocus
                            />
                        </PopoverContent>
                    </Popover>
                    <div className="flex items-center border border-slate-200 rounded-xl p-1 bg-white shadow-sm">
                        <Button variant="ghost" size="icon" className="h-10 w-10 hover:bg-slate-100" onClick={() => setDate(new Date(date.getTime() - 86400000))}>
                            <ChevronLeft className="h-5 w-5" />
                        </Button>
                        <Button variant="ghost" size="sm" className="h-10 px-4 font-bold" onClick={() => setDate(new Date())}>Aujourd'hui</Button>
                        <Button variant="ghost" size="icon" className="h-10 w-10 hover:bg-slate-100" onClick={() => setDate(new Date(date.getTime() + 86400000))}>
                            <ChevronRight className="h-5 w-5" />
                        </Button>
                    </div>
                </div>
            </div>

            <div className="flex items-center gap-3 overflow-x-auto pb-4 scrollbar-none">
                {["All", "scheduled", "checked_in", "in_progress", "completed"].map((status) => (
                    <Button
                        key={status}
                        variant={filter === status ? "default" : "outline"}
                        size="sm"
                        onClick={() => setFilter(status)}
                        className={cn(
                            "rounded-2xl font-bold px-6 h-9 transition-all",
                            filter === status ? "shadow-lg shadow-primary/20" : "border-slate-200 text-slate-600 hover:bg-slate-50"
                        )}
                    >
                        {status === "All" ? "Tous" : getStatusLabel(status)}
                    </Button>
                ))}
            </div>

            <div className="grid gap-6">
                {isLoading ? (
                    <div className="flex flex-col items-center justify-center py-24 bg-white border border-slate-100 rounded-3xl animate-pulse">
                        <Loader2 className="h-12 w-12 text-primary animate-spin mb-4" />
                        <p className="text-slate-400 font-bold uppercase tracking-widest text-xs">Synchronisation Agenda...</p>
                    </div>
                ) : filteredAppointments.length > 0 ? (
                    filteredAppointments.map((app, index) => {
                        const startTime = parseISO(app.start_time);
                        return (
                            <BlurFade key={app.id} delay={0.03 * index} inView>
                                <Card className="overflow-hidden border-none shadow-xl shadow-slate-100 rounded-3xl group transition-all hover:shadow-2xl hover:translate-y-[-2px]">
                                    <div className="flex items-center p-6 bg-white">
                                        <div className="flex flex-col items-center justify-center w-24 border-r border-slate-100 pr-6 mr-6">
                                            <span className="text-xl font-black text-slate-900 tracking-tighter">{format(startTime, "HH:mm")}</span>
                                            <Clock className="h-4 w-4 text-slate-400 mt-1" />
                                        </div>

                                        <div className="flex-1 min-w-0">
                                            <div className="flex items-center gap-3 mb-2">
                                                <h4 className="text-lg font-black text-slate-900 tracking-tight truncate group-hover:text-primary transition-colors cursor-pointer" onClick={() => navigate(`/${slug}/patients/${app.patient_id}`)}>
                                                    {app.patient_name || "Patient Anonyme"}
                                                </h4>
                                                <Badge variant="outline" className={cn("text-[10px] uppercase font-black px-2 py-0.5 rounded-lg border-2", getStatusColor(app.status))}>
                                                    {getStatusLabel(app.status)}
                                                </Badge>
                                            </div>
                                            <div className="flex items-center gap-6 text-sm text-slate-500 font-bold">
                                                <span className="flex items-center gap-2">
                                                    <div className="bg-slate-100 p-1 rounded-md"><User className="h-3.5 w-3.5 text-slate-400" /></div>
                                                    {app.provider_name || "Non assigné"}
                                                </span>
                                                <span className="text-slate-200">•</span>
                                                <span className="uppercase tracking-wider">{app.type}</span>
                                            </div>
                                        </div>

                                        <div className="flex items-center gap-3 ml-6">
                                            <PermissionGate permission="appointments:update">
                                                {app.status.toLowerCase() === "scheduled" && (
                                                    <Button
                                                        size="sm"
                                                        className="bg-emerald-500 hover:bg-emerald-600 text-white font-black rounded-xl px-5 h-10 shadow-lg shadow-emerald-500/20"
                                                        onClick={() => handleCheckIn(app.id, app.patient_name || "")}
                                                    >
                                                        CHECK-IN
                                                    </Button>
                                                )}
                                            </PermissionGate>

                                            <PermissionGate permission="encounters:create">
                                                {app.status.toLowerCase() === "checked_in" && (
                                                    <Button
                                                        size="sm"
                                                        className="bg-primary hover:bg-primary/90 text-white font-black rounded-xl px-5 h-10 shadow-lg shadow-primary/20"
                                                        onClick={() => navigate(`/${slug}/encounters/new?appointment_id=${app.id}&patient_id=${app.patient_id}`)}
                                                    >
                                                        DÉMARRER
                                                    </Button>
                                                )}
                                            </PermissionGate>

                                            <Button variant="ghost" size="icon" className="h-10 w-10 text-slate-400 hover:text-slate-900 hover:bg-slate-100 rounded-full">
                                                <MoreVertical className="h-5 w-5" />
                                            </Button>
                                        </div>
                                    </div>
                                </Card>
                            </BlurFade>
                        );
                    })
                ) : (
                    <div className="flex flex-col items-center justify-center py-32 bg-slate-50/50 border-2 border-dashed border-slate-200 rounded-[2.5rem] text-center">
                        <div className="bg-white p-6 rounded-full shadow-lg border border-slate-100 mb-6">
                            <CalendarIcon className="h-12 w-12 text-slate-300" />
                        </div>
                        <h3 className="text-xl font-bold text-slate-800 tracking-tight">Aucun rendez-vous</h3>
                        <p className="text-slate-400 font-medium max-w-xs mt-2">Aucun patient n'est attendu pour cette date à la clinique.</p>
                        <Button variant="outline" className="mt-8 rounded-xl font-bold border-slate-200" onClick={() => setDate(new Date())}>Revenir à aujourd'hui</Button>
                    </div>
                )}
            </div>
        </div>
    );
}
