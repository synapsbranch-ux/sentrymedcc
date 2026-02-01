import { useParams, useNavigate } from "react-router-dom";
import { useState, useEffect, useCallback } from "react";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
    ArrowLeft,
    Phone,
    Mail,
    MapPin,
    User,
    FileText,
    AlertCircle,
    History,
    ClipboardList,
    Droplets,
    Loader2
} from "lucide-react";
import { BlurFade } from "@/components/ui/blur-fade";
import { getPatient } from "@/services/patients";
import type { Patient } from "@/services/patients";
import { toast } from "sonner";
import { EditPatientModal } from "@/components/patients/patient-modals";

// Calculate age from date of birth
function calculateAge(dob: string): number {
    if (!dob) return 0;
    const birthDate = new Date(dob);
    const today = new Date();
    let age = today.getFullYear() - birthDate.getFullYear();
    const monthDiff = today.getMonth() - birthDate.getMonth();
    if (monthDiff < 0 || (monthDiff === 0 && today.getDate() < birthDate.getDate())) {
        age--;
    }
    return age;
}

export default function PatientDetailPage() {
    const { id, slug } = useParams<{ id: string; slug: string }>();
    const navigate = useNavigate();
    const [patient, setPatient] = useState<Patient | null>(null);
    const [isLoading, setIsLoading] = useState(true);
    const [isEditing, setIsEditing] = useState(false);

    const fetchPatient = useCallback(async () => {
        setIsLoading(true);
        try {
            const data = await getPatient(id!);
            setPatient(data);
        } catch (_err) {
            toast.error("Impossible de charger le dossier patient.");
        } finally {
            setIsLoading(false);
        }
    }, [id]);

    useEffect(() => {
        if (id) fetchPatient();
    }, [id, fetchPatient]);

    if (isLoading) {
        return (
            <div className="flex h-[70vh] items-center justify-center flex-col gap-4">
                <Loader2 className="h-10 w-10 animate-spin text-primary" />
                <p className="font-bold text-slate-500 animate-pulse">Synchronisation du dossier SentryMed...</p>
            </div>
        );
    }

    if (!patient) {
        return (
            <div className="flex flex-col items-center justify-center h-[50vh] space-y-4">
                <AlertCircle className="h-12 w-12 text-destructive" />
                <h2 className="text-xl font-bold">Dossier introuvable</h2>
                <Button variant="outline" onClick={() => navigate(`/${slug}/patients`)}>
                    Retour au répertoire
                </Button>
            </div>
        );
    }

    const patientName = `${patient.first_name} ${patient.last_name}`;
    const age = calculateAge(patient.date_of_birth);
    const genderDisplay = patient.gender === "male" ? "Masculin" : patient.gender === "female" ? "Féminin" : patient.gender;

    return (
        <BlurFade delay={0.1} inView>
            <div className="p-8 space-y-8">
                <div className="flex items-center gap-4">
                    <Button variant="ghost" size="icon" onClick={() => navigate(`/${slug}/patients`)} className="rounded-full hover:bg-slate-100">
                        <ArrowLeft className="h-5 w-5" />
                    </Button>
                    <div className="flex flex-1 items-center justify-between">
                        <div className="flex items-center gap-4">
                            <div className="bg-primary/10 p-4 rounded-3xl">
                                <User className="h-8 w-8 text-primary" />
                            </div>
                            <div>
                                <h2 className="text-3xl font-black tracking-tighter text-slate-900">{patientName}</h2>
                                <div className="flex items-center gap-2 text-sm text-slate-500 font-bold">
                                    <span className="font-mono text-primary bg-primary/5 px-2 py-0.5 rounded-lg border border-primary/10">{patient.mrn}</span>
                                    <span>•</span>
                                    <span className="uppercase">{genderDisplay}</span>
                                    <span>•</span>
                                    <span>{patient.date_of_birth} ({age} ans)</span>
                                    {patient.blood_type && (
                                        <>
                                            <span>•</span>
                                            <Badge variant="outline" className="gap-1 text-red-600 border-red-200 bg-red-50 font-bold px-2 py-0.5">
                                                <Droplets className="h-3 w-3 fill-red-600" />
                                                {patient.blood_type}
                                            </Badge>
                                        </>
                                    )}
                                </div>
                            </div>
                        </div>
                        <div className="flex gap-3">
                            <Button variant="outline" className="rounded-xl font-bold border-slate-200" onClick={() => setIsEditing(true)}>Modifier le dossier</Button>
                            <Button className="bg-primary rounded-xl font-bold shadow-lg shadow-primary/20">Nouvelle Consultation</Button>
                        </div>
                    </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
                    <Card className="md:col-span-1 border-none shadow-xl shadow-slate-200/50 rounded-3xl bg-white overflow-hidden">
                        <CardHeader className="pb-4 bg-slate-50/50 border-b">
                            <CardTitle className="text-sm font-black uppercase tracking-widest text-slate-500 flex items-center gap-2">
                                <ClipboardList className="h-4 w-4 text-primary" />
                                Informations de Contact
                            </CardTitle>
                        </CardHeader>
                        <CardContent className="space-y-6 pt-6 text-sm">
                            <div className="flex items-start gap-4 p-3 rounded-2xl hover:bg-slate-50 transition-colors">
                                <div className="bg-slate-100 p-2 rounded-xl">
                                    <Phone className="h-4 w-4 text-slate-600" />
                                </div>
                                <div>
                                    <div className="font-bold text-slate-900">Téléphone</div>
                                    <div className="text-slate-500 font-medium">{patient.phone || "Non renseigné"}</div>
                                </div>
                            </div>
                            <div className="flex items-start gap-4 p-3 rounded-2xl hover:bg-slate-50 transition-colors">
                                <div className="bg-slate-100 p-2 rounded-xl">
                                    <Mail className="h-4 w-4 text-slate-600" />
                                </div>
                                <div>
                                    <div className="font-bold text-slate-900">E-mail</div>
                                    <div className="text-slate-500 font-medium">{patient.email || "Non renseigné"}</div>
                                </div>
                            </div>
                            <div className="flex items-start gap-4 p-3 rounded-2xl hover:bg-slate-50 transition-colors">
                                <div className="bg-slate-100 p-2 rounded-xl">
                                    <MapPin className="h-4 w-4 text-slate-600" />
                                </div>
                                <div>
                                    <div className="font-bold text-slate-900">Adresse</div>
                                    <div className="text-slate-500 font-medium">{patient.address || "Non renseigné"}</div>
                                </div>
                            </div>
                            <div className="flex items-start gap-4 p-3 rounded-2xl bg-primary/5 border border-primary/10">
                                <div className="bg-primary/10 p-2 rounded-xl">
                                    <AlertCircle className="h-4 w-4 text-primary" />
                                </div>
                                <div>
                                    <div className="font-bold text-primary">Contact d'Urgence</div>
                                    <div className="text-slate-600 font-medium">{patient.emergency_contact || "Aucun contact défini"}</div>
                                </div>
                            </div>
                        </CardContent>
                    </Card>

                    <Card className="md:col-span-2 border-none shadow-xl shadow-slate-200/50 rounded-3xl bg-white overflow-hidden">
                        <Tabs defaultValue="summary" className="w-full">
                            <CardHeader className="p-0 border-b bg-slate-50/50">
                                <TabsList className="w-full justify-start rounded-none bg-transparent h-14 p-0 px-6 gap-6">
                                    <TabsTrigger
                                        value="summary"
                                        className="rounded-none border-b-4 border-transparent data-[state=active]:border-primary data-[state=active]:bg-transparent data-[state=active]:shadow-none font-bold text-slate-500 data-[state=active]:text-primary"
                                    >
                                        Résumé
                                    </TabsTrigger>
                                    <TabsTrigger
                                        value="history"
                                        className="rounded-none border-b-4 border-transparent data-[state=active]:border-primary data-[state=active]:bg-transparent data-[state=active]:shadow-none font-bold text-slate-500 data-[state=active]:text-primary"
                                    >
                                        Antécédents
                                    </TabsTrigger>
                                    <TabsTrigger
                                        value="allergies"
                                        className="rounded-none border-b-4 border-transparent data-[state=active]:border-primary data-[state=active]:bg-transparent data-[state=active]:shadow-none font-bold text-slate-500 data-[state=active]:text-primary"
                                    >
                                        Allergies
                                    </TabsTrigger>
                                    <TabsTrigger
                                        value="documents"
                                        className="rounded-none border-b-4 border-transparent data-[state=active]:border-primary data-[state=active]:bg-transparent data-[state=active]:shadow-none font-bold text-slate-500 data-[state=active]:text-primary"
                                    >
                                        Documents
                                    </TabsTrigger>
                                </TabsList>
                            </CardHeader>
                            <CardContent className="p-8">
                                <TabsContent value="summary" className="mt-0 space-y-6">
                                    <div>
                                        <h3 className="text-xl font-bold text-slate-900 mb-3">Résumé Médical SentryMed</h3>
                                        <p className="text-slate-500 font-medium leading-relaxed">
                                            Profil clinique actif. Cliquez sur chaque onglet pour voir les détails des antécédents, des allergies confirmées et de l'imagerie archivée.
                                        </p>
                                    </div>
                                    <div className="grid grid-cols-2 gap-6">
                                        <div className="p-5 bg-slate-50 rounded-2xl border border-slate-100">
                                            <div className="text-xs text-slate-400 font-black uppercase tracking-widest mb-2">Dernière Tension</div>
                                            <div className="text-2xl font-black text-slate-900 tracking-tighter">130/85 <span className="text-sm font-bold text-slate-400">mmHg</span></div>
                                        </div>
                                        <div className="p-5 bg-slate-50 rounded-2xl border border-slate-100">
                                            <div className="text-xs text-slate-400 font-black uppercase tracking-widest mb-2">Dernier Poids</div>
                                            <div className="text-2xl font-black text-slate-900 tracking-tighter">78.5 <span className="text-sm font-bold text-slate-400">kg</span></div>
                                        </div>
                                    </div>
                                </TabsContent>

                                <TabsContent value="history" className="mt-0 space-y-6">
                                    <div className="flex items-center justify-between">
                                        <h3 className="text-xl font-bold text-slate-900">Antécédents Médicaux</h3>
                                        <Button variant="outline" size="sm" className="rounded-xl font-bold border-slate-200">Ajouter</Button>
                                    </div>
                                    <div className="space-y-4">
                                        <div className="flex items-center justify-between p-4 border border-slate-100 rounded-2xl hover:bg-slate-50 transition-all cursor-pointer">
                                            <div className="flex items-center gap-4">
                                                <div className="bg-primary/10 p-3 rounded-xl">
                                                    <History className="h-5 w-5 text-primary" />
                                                </div>
                                                <div>
                                                    <div className="font-bold text-slate-900">Hypertension</div>
                                                    <div className="text-xs font-bold text-slate-400">Diagnostiqué: 2020</div>
                                                </div>
                                            </div>
                                            <Badge className="bg-emerald-50 text-emerald-600 border-emerald-100 font-bold px-3">Active</Badge>
                                        </div>
                                    </div>
                                </TabsContent>

                                <TabsContent value="allergies" className="mt-0 space-y-6">
                                    <div className="flex items-center justify-between">
                                        <h3 className="text-xl font-bold text-slate-900 tracking-tight">Liste des Allergies</h3>
                                        <Button variant="outline" size="sm" className="text-destructive border-destructive hover:bg-destructive/5 rounded-xl font-bold">ALERTE</Button>
                                    </div>
                                    <div className="space-y-4">
                                        {patient.allergies && patient.allergies.length > 0 ? (
                                            patient.allergies.map((allergy, index) => (
                                                <div key={index} className="flex items-center justify-between p-4 border border-destructive/20 rounded-2xl bg-destructive/5">
                                                    <div className="flex items-center gap-4">
                                                        <div className="bg-destructive/10 p-3 rounded-xl">
                                                            <AlertCircle className="h-5 w-5 text-destructive" />
                                                        </div>
                                                        <div className="font-black text-destructive uppercase tracking-tight">{allergy}</div>
                                                    </div>
                                                    <Badge variant="destructive" className="font-black text-[10px] px-2 py-0.5 rounded-lg">
                                                        CONFIRMÉ
                                                    </Badge>
                                                </div>
                                            ))
                                        ) : (
                                            <div className="text-center py-10 text-slate-400 font-bold italic bg-slate-50 border border-dashed border-slate-200 rounded-2xl">
                                                Aucune allergie critique déclarée.
                                            </div>
                                        )}
                                    </div>
                                </TabsContent>

                                <TabsContent value="documents" className="mt-0 space-y-6">
                                    <div className="flex items-center justify-between">
                                        <h3 className="text-xl font-bold text-slate-900">Dossier Numérique</h3>
                                        <Button variant="outline" size="sm" className="rounded-xl font-bold border-slate-200">Importer</Button>
                                    </div>
                                    <div className="grid grid-cols-2 gap-4">
                                        <div className="flex items-center gap-4 p-4 border border-slate-100 rounded-2xl cursor-pointer hover:bg-slate-50 transition-all">
                                            <div className="bg-slate-100 p-3 rounded-xl text-slate-500">
                                                <FileText className="h-6 w-6" />
                                            </div>
                                            <div className="overflow-hidden">
                                                <div className="text-sm font-bold text-slate-900 truncate">Bilan Janvier.pdf</div>
                                                <div className="text-xs font-bold text-slate-400 uppercase tracking-tighter">22/01 • 1.2 MB</div>
                                            </div>
                                        </div>
                                    </div>
                                </TabsContent>
                            </CardContent>
                        </Tabs>
                    </Card>
                </div>
            </div>

            <EditPatientModal
                patient={patient}
                open={isEditing}
                onOpenChange={setIsEditing}
                onSuccess={fetchPatient}
            />
        </BlurFade>
    );
}
