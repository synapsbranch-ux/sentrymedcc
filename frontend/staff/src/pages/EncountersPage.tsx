import { useNavigate, useParams } from "react-router-dom";
import { useState, useEffect } from "react";
import {
    Table,
    TableBody,
    TableCell,
    TableHead,
    TableHeader,
    TableRow
} from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Stethoscope, ChevronRight, Activity, Heart, Loader2 } from "lucide-react";
import { BlurFade } from "@/components/ui/blur-fade";
import { getEncounters } from "@/services/encounters";
import type { Encounter } from "@/services/encounters";
import { toast } from "sonner";

export default function EncountersPage() {
    const navigate = useNavigate();
    const { slug } = useParams<{ slug: string }>();
    const [encounters, setEncounters] = useState<Encounter[]>([]);
    const [isLoading, setIsLoading] = useState(true);

    useEffect(() => {
        fetchEncounters();
    }, []);

    const fetchEncounters = async () => {
        setIsLoading(true);
        try {
            const data = await getEncounters();
            setEncounters(data);
        } catch (err) {
            toast.error("Échec du chargement des consultations.");
        } finally {
            setIsLoading(false);
        }
    };

    const activeEncounters = encounters.filter(e => e.status.toLowerCase() === "in_progress");

    return (
        <BlurFade delay={0.1} inView>
            <div className="p-8 space-y-8">
                <div className="flex flex-col md:flex-row md:items-center justify-between gap-6">
                    <div>
                        <h2 className="text-3xl font-black tracking-tighter text-slate-900">Consultations & Dossiers EHR</h2>
                        <p className="text-slate-500 font-bold">Gérez les sessions cliniques actives et l'historique médical.</p>
                    </div>
                    <Button
                        className="bg-primary hover:bg-primary/90 rounded-xl font-bold h-12 px-6 shadow-lg shadow-primary/20"
                        onClick={() => navigate(`/${slug}/encounters/new`)}
                    >
                        <Stethoscope className="mr-2 h-5 w-5" />
                        Nouvelle Consultation
                    </Button>
                </div>

                <div className="grid gap-8">
                    {/* Active Sessions */}
                    <div className="rounded-3xl border-none bg-white shadow-xl shadow-slate-200/50 overflow-hidden">
                        <div className="p-6 bg-slate-50/50 border-b flex items-center justify-between">
                            <h3 className="font-black text-slate-900 uppercase tracking-widest text-sm flex items-center gap-3">
                                <Activity className="h-5 w-5 text-emerald-500" />
                                Sessions Actuelles
                            </h3>
                            <Badge className="bg-emerald-500 text-white border-none font-black px-3 py-1 rounded-lg">
                                {activeEncounters.length} EN COURS
                            </Badge>
                        </div>
                        <Table>
                            <TableHeader className="bg-slate-50/20">
                                <TableRow className="hover:bg-transparent border-slate-100">
                                    <TableHead className="font-bold text-slate-600 px-6">Patient</TableHead>
                                    <TableHead className="font-bold text-slate-600">Motif</TableHead>
                                    <TableHead className="font-bold text-slate-600">Signes Vitaux</TableHead>
                                    <TableHead className="font-bold text-slate-600 text-right pr-6">Action</TableHead>
                                </TableRow>
                            </TableHeader>
                            <TableBody>
                                {isLoading ? (
                                    <TableRow>
                                        <TableCell colSpan={4} className="h-32 text-center">
                                            <div className="flex items-center justify-center gap-3">
                                                <Loader2 className="h-6 w-6 animate-spin text-primary" />
                                                <span className="font-bold text-slate-400">Accès aux serveurs EHR...</span>
                                            </div>
                                        </TableCell>
                                    </TableRow>
                                ) : activeEncounters.length > 0 ? (
                                    activeEncounters.map((enc) => (
                                        <TableRow
                                            key={enc.id}
                                            className="cursor-pointer hover:bg-slate-50/50 transition-colors border-slate-50"
                                            onClick={() => navigate(`/${slug}/encounters/${enc.id}`)}
                                        >
                                            <TableCell className="px-6 py-4">
                                                <div className="flex items-center gap-4">
                                                    <div className="h-10 w-10 rounded-xl bg-primary/10 flex items-center justify-center text-primary font-black shadow-sm">
                                                        {(enc.patient_name || "?").charAt(0)}
                                                    </div>
                                                    <div>
                                                        <p className="font-black text-slate-900">{enc.patient_name}</p>
                                                        <p className="text-[10px] text-primary font-bold uppercase tracking-tighter">REF: {enc.id.split('-')[0]}</p>
                                                    </div>
                                                </div>
                                            </TableCell>
                                            <TableCell>
                                                <Badge variant="outline" className="font-bold bg-slate-50 border-slate-200 text-slate-600 px-3">{enc.chief_complaint}</Badge>
                                            </TableCell>
                                            <TableCell>
                                                <div className="flex gap-4 text-xs font-bold text-slate-500">
                                                    <span className="flex items-center gap-1.5">
                                                        <Heart className="h-3.5 w-3.5 text-red-400 fill-red-400/20" />
                                                        BT
                                                    </span>
                                                    <span className="flex items-center gap-1.5">
                                                        <Activity className="h-3.5 w-3.5 text-blue-400" />
                                                        PR
                                                    </span>
                                                </div>
                                            </TableCell>
                                            <TableCell className="text-right pr-6">
                                                <Button variant="ghost" size="icon" className="h-10 w-10 text-slate-300 hover:text-primary transition-all">
                                                    <ChevronRight className="h-5 w-5" />
                                                </Button>
                                            </TableCell>
                                        </TableRow>
                                    ))
                                ) : (
                                    <TableRow>
                                        <TableCell colSpan={4} className="h-24 text-center text-slate-400 font-bold italic">
                                            Aucune session clinique en cours.
                                        </TableCell>
                                    </TableRow>
                                )}
                            </TableBody>
                        </Table>
                    </div>

                    {/* Historical Sessions placeholder or more results if needed */}
                </div>
            </div>
        </BlurFade>
    );
}
