import { useState, useEffect } from "react";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Thermometer, Weight, Ruler, Heart, Droplets } from "lucide-react";

interface VitalsData {
    blood_pressure_systolic?: number;
    blood_pressure_diastolic?: number;
    heart_rate?: number;
    temperature?: number;
    weight?: number;
    height?: number;
    oxygen_saturation?: number;
    respiratory_rate?: number;
}

interface VitalsFormProps {
    data?: VitalsData;
    onChange?: (data: VitalsData) => void;
}

export function VitalsForm({ data, onChange }: VitalsFormProps) {
    const [localVitals, setLocalVitals] = useState<VitalsData>(data || {});
    const [bmi, setBmi] = useState<number | null>(null);

    useEffect(() => {
        if (data) setLocalVitals(data);
    }, [data]);

    useEffect(() => {
        if (localVitals.weight && localVitals.height) {
            const w = localVitals.weight;
            const h = localVitals.height / 100; // cm to m
            if (w > 0 && h > 0) {
                setBmi(parseFloat((w / (h * h)).toFixed(1)));
            } else {
                setBmi(null);
            }
        } else {
            setBmi(null);
        }
    }, [localVitals.weight, localVitals.height]);

    const getBMICategory = (val: number) => {
        if (val < 18.5) return { label: "Insuffisance", color: "text-blue-500 bg-blue-50 border-blue-200" };
        if (val < 25) return { label: "Normal", color: "text-emerald-500 bg-emerald-50 border-emerald-200" };
        if (val < 30) return { label: "Surpoids", color: "text-amber-600 bg-amber-50 border-amber-200" };
        return { label: "Obésité", color: "text-red-500 bg-red-50 border-red-200" };
    };

    const handleInputChange = (field: keyof VitalsData, value: string) => {
        const numVal = value === "" ? undefined : parseFloat(value);
        const updated = { ...localVitals, [field]: numVal };
        setLocalVitals(updated);
        onChange?.(updated);
    };

    return (
        <Card className="border-none shadow-xl shadow-slate-100 rounded-3xl overflow-hidden bg-white">
            <CardContent className="p-8">
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-8">
                    <div className="space-y-6">
                        <div className="grid gap-3">
                            <Label className="flex items-center gap-2 font-black text-xs text-slate-500 uppercase tracking-widest">
                                <Heart className="h-4 w-4 text-primary" />
                                Tension Artérielle (mmHg)
                            </Label>
                            <div className="flex items-center gap-3">
                                <Input
                                    placeholder="Sys"
                                    type="number"
                                    value={localVitals.blood_pressure_systolic || ""}
                                    onChange={(e) => handleInputChange("blood_pressure_systolic", e.target.value)}
                                    className="text-center h-12 rounded-xl font-black text-lg border-slate-100 focus:border-primary"
                                />
                                <span className="text-slate-300 font-extrabold text-2xl">/</span>
                                <Input
                                    placeholder="Dia"
                                    type="number"
                                    value={localVitals.blood_pressure_diastolic || ""}
                                    onChange={(e) => handleInputChange("blood_pressure_diastolic", e.target.value)}
                                    className="text-center h-12 rounded-xl font-black text-lg border-slate-100 focus:border-primary"
                                />
                            </div>
                        </div>
                        <div className="grid gap-3">
                            <Label className="flex items-center gap-2 font-black text-xs text-slate-500 uppercase tracking-widest">
                                <Heart className="h-4 w-4 animate-pulse text-red-500" />
                                Fréquence Cardiaque (bpm)
                            </Label>
                            <Input
                                placeholder="72"
                                type="number"
                                value={localVitals.heart_rate || ""}
                                onChange={(e) => handleInputChange("heart_rate", e.target.value)}
                                className="h-12 rounded-xl font-black text-lg border-slate-100 focus:border-primary"
                            />
                        </div>
                    </div>

                    <div className="space-y-6">
                        <div className="grid gap-3">
                            <Label className="flex items-center gap-2 font-black text-xs text-slate-500 uppercase tracking-widest">
                                <Thermometer className="h-4 w-4 text-amber-500" />
                                Température (°C)
                            </Label>
                            <Input
                                placeholder="36.5"
                                type="number"
                                step="0.1"
                                value={localVitals.temperature || ""}
                                onChange={(e) => handleInputChange("temperature", e.target.value)}
                                className="h-12 rounded-xl font-black text-lg border-slate-100 focus:border-primary"
                            />
                        </div>
                        <div className="grid gap-3">
                            <Label className="flex items-center gap-2 font-black text-xs text-slate-500 uppercase tracking-widest">
                                <Droplets className="h-4 w-4 text-blue-500" />
                                Saturation O₂ (%)
                            </Label>
                            <Input
                                placeholder="98"
                                type="number"
                                value={localVitals.oxygen_saturation || ""}
                                onChange={(e) => handleInputChange("oxygen_saturation", e.target.value)}
                                className="h-12 rounded-xl font-black text-lg border-slate-100 focus:border-primary"
                            />
                        </div>
                    </div>

                    <div className="space-y-6">
                        <div className="grid gap-3">
                            <Label className="flex items-center gap-2 font-black text-xs text-slate-500 uppercase tracking-widest">
                                <Weight className="h-4 w-4 text-slate-600" />
                                Poids (kg)
                            </Label>
                            <Input
                                placeholder="70"
                                type="number"
                                step="0.1"
                                value={localVitals.weight || ""}
                                onChange={(e) => handleInputChange("weight", e.target.value)}
                                className="h-12 rounded-xl font-black text-lg border-slate-100 focus:border-primary"
                            />
                        </div>
                        <div className="grid gap-3">
                            <Label className="flex items-center gap-2 font-black text-xs text-slate-500 uppercase tracking-widest">
                                <Ruler className="h-4 w-4 text-slate-600" />
                                Taille (cm)
                            </Label>
                            <Input
                                placeholder="175"
                                type="number"
                                value={localVitals.height || ""}
                                onChange={(e) => handleInputChange("height", e.target.value)}
                                className="h-12 rounded-xl font-black text-lg border-slate-100 focus:border-primary"
                            />
                        </div>
                    </div>

                    <div className="flex flex-col items-center justify-center p-6 bg-slate-50 rounded-[2rem] border-2 border-dashed border-slate-100">
                        <span className="text-[10px] uppercase font-black text-slate-400 tracking-widest mb-2">INDICE IMC</span>
                        <div className="text-4xl font-black text-primary tracking-tighter">
                            {bmi || "--.-"}
                        </div>
                        {bmi && (
                            <Badge variant="outline" className={`mt-3 font-black px-4 py-1 rounded-lg border-2 ${getBMICategory(bmi).color}`}>
                                {getBMICategory(bmi).label.toUpperCase()}
                            </Badge>
                        )}
                    </div>
                </div>
            </CardContent>
        </Card>
    );
}
