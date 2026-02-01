import { useState, useEffect } from "react";
import {
    Pill,
    AlertTriangle,
    CheckCircle2,
    ChevronRight,
    ChevronLeft,
    Printer,
    ClipboardCheck,
    Loader2
} from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle, CardFooter } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { toast } from "sonner";
import { getPrescription } from "@/services/prescriptions";
import type { Prescription } from "@/services/prescriptions";
import { getProduct } from "@/services/inventory";
import { dispensePrescription } from "@/services/pharmacy";

interface DispenseWorkflowProps {
    prescriptionId: string;
    onComplete: () => void;
}

interface StockInfo {
    [productId: string]: number;
}

export function DispenseWorkflow({ prescriptionId, onComplete }: DispenseWorkflowProps) {
    const [step, setStep] = useState(1);
    const [rx, setRx] = useState<Prescription | null>(null);
    const [loading, setLoading] = useState(true);
    const [stockLevels, setStockLevels] = useState<StockInfo>({});
    const [dispensing, setDispensing] = useState(false);

    useEffect(() => {
        const loadData = async () => {
            try {
                setLoading(true);
                const data = await getPrescription(prescriptionId);
                setRx(data);

                // Fetch stock levels for items
                if (data.items) {
                    const stockMap: StockInfo = {};
                    await Promise.all(data.items.map(async (item: any) => {
                        try {
                            // Assuming item.drug_id corresponds to product_id
                            const product = await getProduct(item.drug_id);
                            stockMap[item.drug_id] = product.stock_level_total || 0;
                        } catch (e) {
                            console.error(`Failed to load stock for ${item.drug_name}`, e);
                        }
                    }));
                    setStockLevels(stockMap);
                }
            } catch (error) {
                toast.error("Impossible de charger l'ordonnance");
            } finally {
                setLoading(false);
            }
        };

        if (prescriptionId) {
            loadData();
        }
    }, [prescriptionId]);

    const handleComplete = async () => {
        setDispensing(true);
        try {
            await dispensePrescription(prescriptionId);
            toast.success("Dispensation terminée avec succès", {
                description: "Le stock a été mis à jour et le reçu a été généré."
            });
            onComplete();
        } catch (error) {
            toast.error("Erreur lors de la dispensation");
            setDispensing(false);
        }
    };

    if (loading) {
        return <div className="flex justify-center p-8"><Loader2 className="h-8 w-8 animate-spin text-muted-foreground" /></div>;
    }

    if (!rx) {
        return <div className="text-center p-8 text-red-500">Erreur : Ordonnance introuvable</div>;
    }

    return (
        <div className="max-w-4xl mx-auto space-y-6">
            {/* Stepper Header */}
            <div className="flex items-center justify-between px-4">
                {[1, 2, 3, 4].map((s) => (
                    <div key={s} className="flex items-center gap-2">
                        <div className={`h-8 w-8 rounded-full flex items-center justify-center font-bold text-sm ${step >= s ? "bg-primary text-white" : "bg-muted text-muted-foreground"
                            }`}>
                            {s}
                        </div>
                        {s < 4 && <div className={`h-[2px] w-12 md:w-24 ${step > s ? "bg-primary" : "bg-muted"}`} />}
                    </div>
                ))}
            </div>

            <Card>
                <CardHeader className="border-b bg-muted/10">
                    <div className="flex justify-between items-start">
                        <div>
                            <CardTitle className="flex items-center gap-2">
                                <Pill className="h-5 w-5 text-primary" />
                                {step === 1 && "Étape 1: Revue de l'Ordonnance"}
                                {step === 2 && "Étape 2: Vérification & Prélèvement"}
                                {step === 3 && "Étape 3: Conseils au Patient"}
                                {step === 4 && "Étape 4: Confirmation & Reçu"}
                            </CardTitle>
                            <p className="text-sm text-muted-foreground mt-1">Prescription {rx.id.slice(0, 8)}...</p>
                        </div>
                        <Badge variant="outline" className="bg-blue-50 text-blue-700">Phase {step} sur 4</Badge>
                    </div>
                </CardHeader>

                <CardContent className="pt-6 space-y-6">
                    {step === 1 && (
                        <div className="space-y-4">
                            {/* Alert simulation - Real implementation would check medical record */}
                            <div className="p-4 bg-yellow-50 border border-yellow-100 rounded-lg flex gap-3">
                                <AlertTriangle className="h-5 w-5 text-yellow-600 shrink-0" />
                                <div>
                                    <h4 className="font-bold text-yellow-800 text-sm">Vérification Clinique</h4>
                                    <p className="text-xs text-yellow-700">Veuillez vérifier les allergies du patient avant de procéder.</p>
                                </div>
                            </div>

                            <div className="space-y-4">
                                <h3 className="font-bold text-sm uppercase text-muted-foreground">Médicaments Prescrits</h3>
                                {rx.items.map((item: any, idx: number) => (
                                    <div key={idx} className="p-4 border rounded-lg bg-muted/5 flex justify-between">
                                        <div>
                                            <p className="font-bold">{item.drug_name || item.name}</p>
                                            <p className="text-xs text-muted-foreground italic">{item.instructions || item.sig}</p>
                                        </div>
                                        <div className="text-right">
                                            <p className="font-mono font-bold text-primary">{item.quantity} unités</p>
                                        </div>
                                    </div>
                                ))}
                            </div>
                        </div>
                    )}

                    {step === 2 && (
                        <div className="space-y-4">
                            {rx.items.map((item: any, idx: number) => {
                                const currentStock = stockLevels[item.drug_id] || 0;
                                const isLowStock = currentStock < item.quantity;

                                return (
                                    <div key={idx} className="p-4 border rounded-lg space-y-3">
                                        <div className="flex justify-between items-start">
                                            <h4 className="font-bold">{item.drug_name || item.name}</h4>
                                            <Badge variant={!isLowStock ? "secondary" : "destructive"}>
                                                Stock: {currentStock}
                                            </Badge>
                                        </div>
                                        <div className="grid grid-cols-2 gap-4">
                                            <div className="space-y-2">
                                                <Label className="text-xs">Quantité demandée</Label>
                                                <Input value={item.quantity} disabled className="bg-muted" />
                                            </div>
                                            <div className="space-y-2">
                                                <Label className="text-xs">Quantité prélevée</Label>
                                                <Input defaultValue={item.quantity} type="number" />
                                            </div>
                                        </div>
                                    </div>
                                );
                            })}
                        </div>
                    )}

                    {step === 3 && (
                        <div className="space-y-4">
                            <div className="space-y-2">
                                <Label>Notes de conseil au patient</Label>
                                <Textarea
                                    placeholder="Ex: Prendre après les repas, éviter l'alcool..."
                                    className="min-h-[100px]"
                                />
                            </div>
                            <div className="flex items-center gap-2 p-3 bg-blue-50 border border-blue-100 rounded-lg">
                                <Input type="checkbox" className="h-4 w-4 w-auto" id="counsel" />
                                <Label htmlFor="counsel" className="text-sm font-medium text-blue-700">Le patient a été conseillé sur l'usage de ses médicaments.</Label>
                            </div>
                        </div>
                    )}

                    {step === 4 && (
                        <div className="flex flex-col items-center justify-center py-10 space-y-4">
                            <div className="h-16 w-16 bg-green-100 rounded-full flex items-center justify-center">
                                <CheckCircle2 className="h-10 w-10 text-green-600" />
                            </div>
                            <div className="text-center">
                                <h3 className="text-xl font-bold">Prêt pour la dispensation</h3>
                                <p className="text-muted-foreground italic">Veuillez imprimer le reçu et remettre les médicaments au patient.</p>
                            </div>
                            <Button variant="outline" className="w-full md:w-auto">
                                <Printer className="mr-2 h-4 w-4" />
                                <Printer className="mr-2 h-4 w-4" />
                                Imprimer le Reçu
                            </Button>
                        </div>
                    )}
                </CardContent>

                <CardFooter className="border-t bg-muted/5 flex justify-between p-4">
                    <Button
                        variant="ghost"
                        onClick={() => setStep(step - 1)}
                        disabled={step === 1 || dispensing}
                    >
                        <ChevronLeft className="mr-2 h-4 w-4" />
                        Retour
                    </Button>

                    {step < 4 ? (
                        <Button onClick={() => setStep(step + 1)} className="bg-primary">
                            Suivant
                            <ChevronRight className="ml-2 h-4 w-4" />
                        </Button>
                    ) : (
                        <Button onClick={handleComplete} className="bg-green-600 hover:bg-green-700" disabled={dispensing}>
                            {dispensing ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <ClipboardCheck className="mr-2 h-4 w-4" />}
                            Terminer la Dispensation
                        </Button>
                    )}
                </CardFooter>
            </Card>
        </div>
    );
}
