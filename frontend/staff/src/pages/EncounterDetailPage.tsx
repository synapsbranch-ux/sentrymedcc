import { useNavigate, useParams, useSearchParams } from "react-router-dom";
import { useState, useEffect } from "react";
import { VitalsForm } from "@/components/encounters/vitals-form";
import { SoapForm } from "@/components/encounters/soap-form";
import { DiagnosisSearch } from "@/components/encounters/diagnosis-search";
import { PrescriptionForm } from "@/components/prescriptions/prescription-form";
import { Button } from "@/components/ui/button";
import { ChevronLeft, Save, ShieldCheck, User, Loader2, AlertCircle } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { BlurFade } from "@/components/ui/blur-fade";
import { getEncounter, createEncounter, updateEncounter } from "@/services/encounters";
import type { Encounter, CreateEncounterData } from "@/services/encounters";
import { getPatient } from "@/services/patients";
import type { Patient } from "@/services/patients";
import { toast } from "sonner";
import { cn } from "@/lib/utils";

export default function EncounterDetailPage() {
    const navigate = useNavigate();
    const { id, slug } = useParams<{ id: string; slug: string }>();
    const [searchParams] = useSearchParams();
    const patientIdFromQuery = searchParams.get("patient_id");

    const [encounter, setEncounter] = useState<Partial<Encounter> | null>(null);
    const [patient, setPatient] = useState<Patient | null>(null);
    const [isLoading, setIsLoading] = useState(true);
    const [isSaving, setIsSaving] = useState(false);

    const isNew = id === "new";

    useEffect(() => {
        const fetchData = async () => {
            setIsLoading(true);
            try {
                if (isNew) {
                    if (patientIdFromQuery) {
                        const pData = await getPatient(patientIdFromQuery);
                        setPatient(pData);
                        setEncounter({
                            patient_id: pData.id,
                            status: "in_progress",
                            chief_complaint: "",
                            objective_notes: "",
                            assessment_notes: "",
                            plan_notes: "",
                        });
                    }
                } else if (id) {
                    const eData = await getEncounter(id);
                    setEncounter(eData);
                    const pData = await getPatient(eData.patient_id);
                    setPatient(pData);
                }
            } catch (_err) {
                toast.error("Échec de la récupération des données cliniques.");
            } finally {
                setIsLoading(false);
            }
        };
        fetchData();
    }, [id, isNew, patientIdFromQuery]);

    const handleSave = async (complete: boolean = false) => {
        if (!encounter || !patient) return;
        setIsSaving(true);
        try {
            const status = complete ? "completed" : "in_progress";

            if (isNew) {
                const createData: CreateEncounterData = {
                    patient_id: patient.id,
                    status: status as 'in_progress' | 'completed',
                    chief_complaint: encounter.chief_complaint || "",
                    objective_notes: encounter.objective_notes,
                    assessment_notes: encounter.assessment_notes,
                    plan_notes: encounter.plan_notes,
                    encounter_type: "routine", // Default or form field
                    vital_signs: encounter.vital_signs,
                    diagnoses: encounter.diagnoses
                };
                const created = await createEncounter(createData);
                toast.success("Consultation créée.");
                navigate(`/${slug}/encounters/${created.id}`);
            } else {
                const updateData = {
                    ...encounter,
                    status: status
                };
                await updateEncounter(id!, updateData);
                toast.success(complete ? "Consultation clôturée." : "Brouillon enregistré.");
                if (complete) navigate(`/${slug}/encounters`);
            }
        } catch (_err) {
            toast.error("Erreur lors de l'enregistrement.");
        } finally {
            setIsSaving(false);
        }
    };

    if (isLoading) {
        return (
            <div className="flex h-[70vh] items-center justify-center flex-col gap-4">
                <Loader2 className="h-10 w-10 animate-spin text-primary" />
                <p className="font-black text-slate-500">Ouverture du dossier clinique SentryMed...</p>
            </div>
        );
    }

    if (!patient || !encounter) {
        return (
            <div className="flex flex-col items-center justify-center h-[50vh] space-y-4">
                <AlertCircle className="h-12 w-12 text-destructive" />
                <h2 className="text-xl font-bold">Session introuvable ou invalide</h2>
                <Button variant="outline" onClick={() => navigate(`/${slug}/encounters`)}>
                    Retour aux consultations
                </Button>
            </div>
        );
    }

    return (
        <BlurFade delay={0.1} inView>
            <div className="flex flex-col h-full bg-slate-50/30">
                <div className="p-6 border-b bg-white/80 backdrop-blur-md sticky top-0 z-20 shadow-sm">
                    <div className="flex items-center justify-between max-w-7xl mx-auto w-full">
                        <div className="flex items-center gap-6">
                            <Button variant="ghost" size="icon" onClick={() => navigate(-1)} className="rounded-full hover:bg-slate-100 h-12 w-12">
                                <ChevronLeft className="h-6 w-6" />
                            </Button>
                            <div>
                                <div className="flex items-center gap-3">
                                    <h2 className="text-3xl font-black tracking-tighter text-slate-900">Consultation Médicale</h2>
                                    <Badge className={cn(
                                        "font-black tracking-widest px-3 py-1 rounded-lg border-none",
                                        encounter.status === "completed" ? "bg-slate-200 text-slate-600" : "bg-emerald-500 text-white shadow-lg shadow-emerald-500/20"
                                    )}>
                                        {encounter.status?.toUpperCase() || "ACTIVE"}
                                    </Badge>
                                </div>
                                <div className="flex items-center gap-3 text-sm text-slate-500 font-bold mt-1">
                                    <div className="bg-primary/10 p-1.5 rounded-lg"><User className="h-4 w-4 text-primary" /></div>
                                    <span className="text-slate-800 font-black">{patient.first_name} {patient.last_name}</span>
                                    <span className="text-slate-200">•</span>
                                    <span className="font-mono text-primary">{patient.mrn}</span>
                                    <span className="text-slate-200">•</span>
                                    <span className="uppercase">{patient.gender}</span>
                                </div>
                            </div>
                        </div>
                        <div className="flex items-center gap-4">
                            <Button variant="outline" className="h-12 rounded-xl font-black border-slate-200 bg-white" onClick={() => handleSave(false)} disabled={isSaving}>
                                {isSaving ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <Save className="mr-2 h-4 w-4" />}
                                SAUVEGARDER
                            </Button>
                            <Button className="h-12 bg-primary hover:bg-primary/90 rounded-xl font-black px-8 shadow-xl shadow-primary/20" onClick={() => handleSave(true)} disabled={isSaving}>
                                <ShieldCheck className="mr-2 h-5 w-5" />
                                CLÔTURER LE DOSSIER
                            </Button>
                        </div>
                    </div>
                </div>

                <div className="flex-1 p-8">
                    <div className="max-w-5xl mx-auto space-y-12">
                        <section className="space-y-6">
                            <div className="flex items-center gap-4">
                                <div className="h-2 w-12 bg-primary rounded-full" />
                                <h3 className="text-xl font-black text-slate-900 tracking-tight uppercase">Signes Vitaux</h3>
                            </div>
                            <VitalsForm
                                data={encounter.vital_signs}
                                onChange={(vitals) => setEncounter({ ...encounter, vital_signs: vitals })}
                            />
                        </section>

                        <section className="space-y-6">
                            <div className="flex items-center gap-4">
                                <div className="h-2 w-12 bg-blue-500 rounded-full" />
                                <h3 className="text-xl font-black text-slate-900 tracking-tight uppercase">Documentation Clinique (SOAP)</h3>
                            </div>
                            <SoapForm
                                data={{
                                    subjective: encounter.chief_complaint,
                                    objective: encounter.objective_notes,
                                    assessment: encounter.assessment_notes,
                                    plan: encounter.plan_notes
                                }}
                                onChange={(notes) => setEncounter({
                                    ...encounter,
                                    chief_complaint: notes.subjective,
                                    objective_notes: notes.objective,
                                    assessment_notes: notes.assessment,
                                    plan_notes: notes.plan
                                })}
                            />
                        </section>

                        <section className="space-y-6">
                            <div className="flex items-center gap-4">
                                <div className="h-2 w-12 bg-amber-500 rounded-full" />
                                <h3 className="text-xl font-black text-slate-900 tracking-tight uppercase">Diagnostics & Codification</h3>
                            </div>
                            <DiagnosisSearch
                                selected={encounter.diagnoses?.map(d => d.icd10_code) || []}
                                onChange={(codes) => {
                                    // Map codes back to DiagnosisData format - this is a simplification
                                    // In a real app we'd need to lookup the description etc.
                                    // For now we just create placeholder data to satisfy the type
                                    const newDiagnoses = codes.map(code => ({
                                        icd10_code: code,
                                        description: "Diagnose " + code, // This would need a lookup
                                        type: "primary" as const,
                                        status: "active" as const
                                    }));
                                    setEncounter({ ...encounter, diagnoses: newDiagnoses });
                                }}
                            />
                        </section>

                        <section className="space-y-6">
                            <div className="flex items-center gap-4">
                                <div className="h-2 w-12 bg-indigo-500 rounded-full" />
                                <h3 className="text-xl font-black text-slate-900 tracking-tight uppercase">Prescriptions & Médication</h3>
                            </div>
                            <PrescriptionForm
                                encounterId={id === "new" ? undefined : id}
                                patientId={patient.id}
                            />
                        </section>
                    </div>
                </div>
            </div>
        </BlurFade>
    );
}
