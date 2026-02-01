import { useState } from "react";
import { Card, CardContent, CardHeader, CardTitle, CardFooter } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { FlaskConical, Save, CheckCircle2, AlertCircle, Info } from "lucide-react";
import { toast } from "sonner";

interface LabField {
    name: string;
    value: string;
    unit: string;
    min: number;
    max: number;
}

export function ResultEntryForm() {
    const [fields, setFields] = useState<LabField[]>([
        { name: "Hémoglobine", value: "", unit: "g/dL", min: 13.5, max: 17.5 },
        { name: "Hématocrite", value: "", unit: "%", min: 41, max: 50 },
        { name: "Leucocytes (WBC)", value: "", unit: "x10³/µL", min: 4.5, max: 11.0 },
        { name: "Plaquettes", value: "", unit: "x10³/µL", min: 150, max: 450 }
    ]);

    const handleValueChange = (index: number, val: string) => {
        const newFields = [...fields];
        newFields[index].value = val;
        setFields(newFields);
    };

    const getFlag = (field: LabField) => {
        if (!field.value) return null;
        const val = parseFloat(field.value);
        if (isNaN(val)) return null;
        if (val < field.min) return { label: "LOW", color: "text-red-600 bg-red-50 border-red-200" };
        if (val > field.max) return { label: "HIGH", color: "text-red-600 bg-red-50 border-red-200" };
        return { label: "NORMAL", color: "text-green-600 bg-green-50 border-green-200" };
    };

    const handleValidate = () => {
        toast.success("Résultats validés", {
            description: "Les résultats ont été transmis au médecin prescripteur."
        });
    };

    return (
        <Card className="border-primary/10">
            <CardHeader className="bg-primary/5 pb-4 border-b">
                <CardTitle className="text-lg flex items-center gap-2">
                    <FlaskConical className="h-5 w-5 text-primary" />
                    Saisie de Résultats: Hémogramme (CBC)
                </CardTitle>
            </CardHeader>
            <CardContent className="pt-6 space-y-6">
                <div className="grid gap-6">
                    {fields.map((field, index) => {
                        const flag = getFlag(field);
                        return (
                            <div key={field.name} className="grid grid-cols-1 md:grid-cols-4 items-center gap-4 p-3 rounded-lg hover:bg-muted/30 transition-colors">
                                <div className="md:col-span-1">
                                    <Label className="font-bold">{field.name}</Label>
                                    <p className="text-[10px] text-muted-foreground">Réf: {field.min} - {field.max} {field.unit}</p>
                                </div>
                                <div className="flex items-center gap-2 md:col-span-2">
                                    <Input
                                        placeholder="0.00"
                                        value={field.value}
                                        onChange={(e) => handleValueChange(index, e.target.value)}
                                        className={`text-right font-mono ${flag?.label !== "NORMAL" && flag ? "border-red-500 ring-red-500" : ""}`}
                                    />
                                    <span className="text-sm font-medium w-16">{field.unit}</span>
                                </div>
                                <div className="flex justify-end md:col-span-1">
                                    {flag && (
                                        <Badge variant="outline" className={`font-bold ${flag.color}`}>
                                            {flag.label === "LOW" && <AlertCircle className="h-3 w-3 mr-1" />}
                                            {flag.label === "HIGH" && <AlertCircle className="h-3 w-3 mr-1" />}
                                            {flag.label === "NORMAL" && <CheckCircle2 className="h-3 w-3 mr-1" />}
                                            {flag.label}
                                        </Badge>
                                    )}
                                </div>
                            </div>
                        );
                    })}
                </div>

                <div className="p-4 bg-muted/50 rounded-lg border border-dashed flex gap-3">
                    <Info className="h-5 w-5 text-primary shrink-0" />
                    <p className="text-xs text-muted-foreground">
                        L'auto-flagging est basé sur les valeurs de référence standard pour adultes.
                        Veuillez vérifier les résultats critiques avant validation.
                    </p>
                </div>
            </CardContent>
            <CardFooter className="bg-primary/5 flex justify-between border-t p-4">
                <Button variant="outline">
                    <Save className="mr-2 h-4 w-4" />
                    Brouillon
                </Button>
                <Button className="bg-primary" onClick={handleValidate}>
                    <CheckCircle2 className="mr-2 h-4 w-4" />
                    Valider les Résultats
                </Button>
            </CardFooter>
        </Card>
    );
}
