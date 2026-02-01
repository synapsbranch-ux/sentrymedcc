import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";

interface SoapData {
    subjective?: string;
    objective?: string;
    assessment?: string;
    plan?: string;
}

interface SoapFormProps {
    data?: SoapData;
    onChange?: (data: SoapData) => void;
}

export function SoapForm({ data, onChange }: SoapFormProps) {
    const handleNoteChange = (field: keyof SoapData, value: string) => {
        onChange?.({ ...data, [field]: value });
    };

    return (
        <div className="space-y-8">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                <Card className="border-none shadow-xl shadow-slate-100 rounded-3xl overflow-hidden bg-white">
                    <CardHeader className="pb-4 bg-blue-50/50">
                        <CardTitle className="text-md font-black flex items-center gap-3 text-blue-700 uppercase tracking-tight">
                            <span className="flex items-center justify-center w-8 h-8 rounded-xl bg-blue-600 shadow-lg shadow-blue-600/20 text-white text-[14px]">S</span>
                            Subjectif (Plaintes)
                        </CardTitle>
                    </CardHeader>
                    <CardContent className="pt-6">
                        <Label className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-3 block">Symptômes rapportés et motif de consultation</Label>
                        <Textarea
                            placeholder="Ex: Douleurs thoraciques depuis 2 jours, toux sèche..."
                            className="min-h-[140px] rounded-2xl border-slate-100 resize-none focus-visible:ring-blue-500 font-medium"
                            value={data?.subjective || ""}
                            onChange={(e) => handleNoteChange("subjective", e.target.value)}
                        />
                    </CardContent>
                </Card>

                <Card className="border-none shadow-xl shadow-slate-100 rounded-3xl overflow-hidden bg-white">
                    <CardHeader className="pb-4 bg-emerald-50/50">
                        <CardTitle className="text-md font-black flex items-center gap-3 text-emerald-700 uppercase tracking-tight">
                            <span className="flex items-center justify-center w-8 h-8 rounded-xl bg-emerald-600 shadow-lg shadow-emerald-600/20 text-white text-[14px]">O</span>
                            Objectif (Examen)
                        </CardTitle>
                    </CardHeader>
                    <CardContent className="pt-6">
                        <Label className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-3 block">Résultats de l'examen physique et observations</Label>
                        <Textarea
                            placeholder="Ex: Température 38.5, bruits cardiaques normaux, râles à la base gauche..."
                            className="min-h-[140px] rounded-2xl border-slate-100 resize-none focus-visible:ring-emerald-500 font-medium"
                            value={data?.objective || ""}
                            onChange={(e) => handleNoteChange("objective", e.target.value)}
                        />
                    </CardContent>
                </Card>

                <Card className="border-none shadow-xl shadow-slate-100 rounded-3xl overflow-hidden bg-white">
                    <CardHeader className="pb-4 bg-amber-50/50">
                        <CardTitle className="text-md font-black flex items-center gap-3 text-amber-700 uppercase tracking-tight">
                            <span className="flex items-center justify-center w-8 h-8 rounded-xl bg-amber-600 shadow-lg shadow-amber-600/20 text-white text-[14px]">A</span>
                            Évaluation (Diagnostic)
                        </CardTitle>
                    </CardHeader>
                    <CardContent className="pt-6">
                        <Label className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-3 block">Analyse clinique et hypothèses diagnostiques</Label>
                        <Textarea
                            placeholder="Ex: Possible pneumopathie franche lobaire aiguë..."
                            className="min-h-[140px] rounded-2xl border-slate-100 resize-none focus-visible:ring-amber-500 font-medium"
                            value={data?.assessment || ""}
                            onChange={(e) => handleNoteChange("assessment", e.target.value)}
                        />
                    </CardContent>
                </Card>

                <Card className="border-none shadow-xl shadow-slate-100 rounded-3xl overflow-hidden bg-white">
                    <CardHeader className="pb-4 bg-indigo-50/50">
                        <CardTitle className="text-md font-black flex items-center gap-3 text-indigo-700 uppercase tracking-tight">
                            <span className="flex items-center justify-center w-8 h-8 rounded-xl bg-indigo-600 shadow-lg shadow-indigo-600/20 text-white text-[14px]">P</span>
                            Plan (Traitement)
                        </CardTitle>
                    </CardHeader>
                    <CardContent className="pt-6">
                        <Label className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-3 block">Prescriptions, examens et recommandations</Label>
                        <Textarea
                            placeholder="Ex: Rx Thorax, Amoxicilline 1g 3x/jour, repos total..."
                            className="min-h-[140px] rounded-2xl border-slate-100 resize-none focus-visible:ring-indigo-500 font-medium"
                            value={data?.plan || ""}
                            onChange={(e) => handleNoteChange("plan", e.target.value)}
                        />
                    </CardContent>
                </Card>
            </div>
        </div>
    );
}
