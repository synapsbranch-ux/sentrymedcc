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
import {
    ArrowRight,
    ClipboardList,
    PackageCheck,
    Loader2
} from "lucide-react";
import { Dialog, DialogContent, DialogTrigger, DialogHeader, DialogTitle, DialogDescription } from "@/components/ui/dialog";
import { DispenseWorkflow } from "./dispense-workflow";
import { toast } from "sonner";
import { getPrescriptions } from "@/services/prescriptions";
import { format, parseISO } from "date-fns";

export function PharmacyQueue() {
    const [prescriptions, setPrescriptions] = useState<any[]>([]);
    const [isLoading, setIsLoading] = useState(true);

    useEffect(() => {
        fetchPrescriptions();
    }, []);

    const fetchPrescriptions = async () => {
        setIsLoading(true);
        try {
            const data = await getPrescriptions();
            // Filter for active/ready prescriptions
            setPrescriptions(data.filter((rx: any) => rx.status === "active" || rx.status === "signed"));
        } catch (err) {
            toast.error("Échec du chargement de la file d'attente.");
        } finally {
            setIsLoading(false);
        }
    };

    return (
        <div className="rounded-[2.5rem] border-none bg-white shadow-2xl shadow-slate-200/50 overflow-hidden">
            <div className="p-8 bg-indigo-50/30 border-b border-indigo-50 flex items-center justify-between">
                <h3 className="font-black flex items-center gap-3 text-slate-900 uppercase tracking-tight">
                    <ClipboardList className="h-6 w-6 text-indigo-600" />
                    File d'Attente de Dispensation
                </h3>
                <Badge className="bg-indigo-600 text-white border-none font-black px-4 py-1.5 rounded-xl">
                    {prescriptions.length} EN ATTENTE
                </Badge>
            </div>
            <Table>
                <TableHeader className="bg-slate-50/50">
                    <TableRow className="border-slate-50 hover:bg-transparent">
                        <TableHead className="font-black text-slate-400 uppercase text-[10px] tracking-widest px-8 h-16">ID / Date</TableHead>
                        <TableHead className="font-black text-slate-400 uppercase text-[10px] tracking-widest h-16">Patient</TableHead>
                        <TableHead className="font-black text-slate-400 uppercase text-[10px] tracking-widest h-16">Médicaments</TableHead>
                        <TableHead className="font-black text-slate-400 uppercase text-[10px] tracking-widest h-16 text-right pr-8">Action</TableHead>
                    </TableRow>
                </TableHeader>
                <TableBody>
                    {isLoading ? (
                        <TableRow>
                            <TableCell colSpan={4} className="h-64 text-center">
                                <div className="flex flex-col items-center justify-center gap-4">
                                    <Loader2 className="h-10 w-10 animate-spin text-indigo-600" />
                                    <p className="font-black text-slate-400 text-sm">Chargement des ordonnances sécurisées...</p>
                                </div>
                            </TableCell>
                        </TableRow>
                    ) : prescriptions.length > 0 ? (
                        prescriptions.map((rx) => (
                            <TableRow key={rx.id} className="group border-slate-50 hover:bg-slate-50/50 transition-colors">
                                <TableCell className="px-8 py-6">
                                    <div className="font-black text-slate-900 tracking-tighter">#{rx.id.split('-')[0]}</div>
                                    <div className="text-[10px] font-black text-slate-300 uppercase mt-1">
                                        {rx.created_at ? format(parseISO(rx.created_at), "dd MMM HH:mm") : "N/A"}
                                    </div>
                                </TableCell>
                                <TableCell>
                                    <div className="font-black text-slate-800 text-sm">{rx.patient_name || "Patient EHR"}</div>
                                    <Badge variant="outline" className="text-[9px] uppercase font-black mt-1.5 border-indigo-100 text-indigo-500 bg-indigo-50/30 px-2 rounded-lg">
                                        {rx.status}
                                    </Badge>
                                </TableCell>
                                <TableCell>
                                    <div className="space-y-2">
                                        {rx.items?.map((item: any, idx: number) => (
                                            <div key={idx} className="flex items-center gap-2 text-xs font-bold text-slate-600">
                                                <div className="h-2 w-2 rounded-full bg-indigo-400" />
                                                <span>{item.product_name}</span>
                                                <span className="text-slate-300 font-black">•</span>
                                                <span className="text-[10px] text-slate-400 bg-slate-100 px-1.5 py-0.5 rounded uppercase">{item.dosage_instruction}</span>
                                            </div>
                                        ))}
                                        {(!rx.items || rx.items.length === 0) && (
                                            <span className="text-xs italic text-slate-300 font-bold">Détails non chargés</span>
                                        )}
                                    </div>
                                </TableCell>
                                <TableCell className="text-right pr-8">
                                    <Dialog>
                                        <DialogTrigger asChild>
                                            <Button className="rounded-xl font-black text-[10px] tracking-widest bg-indigo-600 hover:bg-slate-900 transition-all shadow-lg shadow-indigo-200 h-10 px-6">
                                                DISPENSER
                                                <ArrowRight className="ml-2 h-4 w-4" />
                                            </Button>
                                        </DialogTrigger>
                                        <DialogContent className="max-w-5xl h-[90vh] overflow-y-auto rounded-[3rem] border-none shadow-2xl p-0">
                                            <div className="h-full bg-slate-50/50 p-8">
                                                <DialogHeader className="mb-8">
                                                    <DialogTitle className="flex items-center gap-3 text-2xl font-black tracking-tighter">
                                                        <div className="bg-primary p-3 rounded-2xl text-white shadow-xl shadow-primary/20">
                                                            <PackageCheck className="h-6 w-6" />
                                                        </div>
                                                        Flux de Dispensation SentryMed
                                                    </DialogTitle>
                                                    <DialogDescription className="text-slate-500 font-bold ml-14">
                                                        Vérification clinique et mise à jour des stocks en temps réel.
                                                    </DialogDescription>
                                                </DialogHeader>
                                                <DispenseWorkflow
                                                    prescriptionId={rx.id}
                                                    onComplete={() => {
                                                        fetchPrescriptions();
                                                        toast.success("Dispensation confirmée.");
                                                    }}
                                                />
                                            </div>
                                        </DialogContent>
                                    </Dialog>
                                </TableCell>
                            </TableRow>
                        )
                        )) : (
                        <TableRow>
                            <TableCell colSpan={4} className="h-32 text-center text-slate-300 font-bold italic">
                                Aucune ordonnance en attente de dispensation.
                            </TableCell>
                        </TableRow>
                    )}
                </TableBody>
            </Table>
        </div>
    );
}
