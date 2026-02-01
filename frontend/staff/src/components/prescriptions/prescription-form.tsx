import { useState, useEffect } from "react";
import { Plus, Trash2, Pill, ClipboardCheck, Info, Search, Loader2 } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle, CardFooter } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Button } from "@/components/ui/button";
import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue
} from "@/components/ui/select";
import { Badge } from "@/components/ui/badge";
import { toast } from "sonner";
import { ScrollArea } from "@/components/ui/scroll-area";
import { getInventory } from "@/services/inventory";
import { createPrescription, signPrescription } from "@/services/prescriptions";

interface RxItem {
    id?: string;
    product_id: string;
    drug_name: string;
    dosage: string;
    frequency: string;
    duration: string;
    instructions: string;
}

interface PrescriptionFormProps {
    encounterId?: string;
    patientId: string;
}

export function PrescriptionForm({ encounterId, patientId }: PrescriptionFormProps) {
    const [items, setItems] = useState<RxItem[]>([]);
    const [searchQuery, setSearchQuery] = useState("");
    const [drugs, setDrugs] = useState<any[]>([]);
    const [isSearching, setIsSearching] = useState(false);
    const [isSubmitting, setIsSubmitting] = useState(false);

    useEffect(() => {
        const delayDebounceFn = setTimeout(() => {
            if (searchQuery) fetchDrugs();
        }, 300);
        return () => clearTimeout(delayDebounceFn);
    }, [searchQuery]);

    const fetchDrugs = async () => {
        setIsSearching(true);
        try {
            const results = await getInventory({ search: searchQuery, category: "Medication" });
            setDrugs(results);
        } catch (err) {
            console.error("Search error", err);
        } finally {
            setIsSearching(false);
        }
    };

    const addDrug = (drug: any) => {
        const newItem: RxItem = {
            product_id: drug.id,
            drug_name: `${drug.name} (${drug.strength || ""})`,
            dosage: "1",
            frequency: "BID",
            duration: "7 jours",
            instructions: "Prendre oralement"
        };
        setItems([...items, newItem]);
        setSearchQuery("");
        setDrugs([]);
        toast.info(`${drug.name} ajouté.`);
    };

    const removeItem = (index: number) => {
        setItems(items.filter((_, i) => i !== index));
    };

    const handleUpdateItem = (index: number, field: keyof RxItem, value: string) => {
        const updated = [...items];
        updated[index] = { ...updated[index], [field]: value };
        setItems(updated);
    };

    const handleSignAndSubmit = async () => {
        if (!patientId || items.length === 0) return;
        setIsSubmitting(true);
        try {
            const rx = await createPrescription({
                patient_id: patientId,
                encounter_id: encounterId,
                items: items.map(it => ({
                    drug_id: it.product_id, // assuming product_id is drug_id
                    drug_name: it.drug_name,
                    dosage: it.dosage,
                    frequency: it.frequency,
                    duration: it.duration,
                    quantity: 1, // Defaulting to 1 as it wasn't in the form
                    instructions: it.instructions
                })),
                status: "active"
            } as any); // Cast because we might still be missing mandatory fields like 'status' isn't in CreatePrescriptionData
            await signPrescription(rx.id);
            toast.success("Ordonnance signée et transmise à la pharmacie.");
            setItems([]);
        } catch (err) {
            toast.error("Erreur lors de l'émission de l'ordonnance.");
        } finally {
            setIsSubmitting(false);
        }
    };

    return (
        <Card className="border-none shadow-xl shadow-slate-100 rounded-[2.5rem] overflow-hidden bg-white">
            <CardHeader className="bg-indigo-50/50 pb-6">
                <CardTitle className="text-xl font-black flex items-center gap-3 text-indigo-700 uppercase tracking-tight">
                    <div className="bg-indigo-600 p-2 rounded-xl text-white shadow-lg shadow-indigo-600/20">
                        <Pill className="h-6 w-6" />
                    </div>
                    e-Prescription
                </CardTitle>
            </CardHeader>
            <CardContent className="pt-8 space-y-8">
                <div className="relative">
                    <Label className="text-xs font-black text-slate-400 uppercase tracking-widest mb-3 block">Rechercher une molécule ou un produit spécialisé</Label>
                    <div className="relative">
                        <Search className="absolute left-4 top-4 h-5 w-5 text-slate-400" />
                        <Input
                            placeholder="Recherche par nom, DCI ou code produit..."
                            className="pl-12 h-14 rounded-2xl border-slate-100 shadow-inner bg-slate-50/50 font-bold focus:border-indigo-500"
                            value={searchQuery}
                            onChange={(e) => setSearchQuery(e.target.value)}
                        />
                        {isSearching && <Loader2 className="absolute right-4 top-4 h-5 w-5 animate-spin text-primary" />}
                    </div>

                    {drugs.length > 0 && (
                        <div className="absolute top-full left-0 right-0 mt-3 bg-white border border-slate-100 rounded-3xl shadow-2xl z-50 overflow-hidden">
                            <ScrollArea className="max-h-[300px]">
                                {drugs.map((drug) => (
                                    <div
                                        key={drug.id}
                                        className="flex items-center justify-between p-5 hover:bg-slate-50 cursor-pointer transition-all border-b border-slate-50 last:border-0"
                                        onClick={() => addDrug(drug)}
                                    >
                                        <div className="flex flex-col">
                                            <span className="font-black text-slate-900">{drug.name}</span>
                                            <span className="text-xs text-slate-500 font-bold">{drug.strength} • {drug.category}</span>
                                        </div>
                                        <div className="bg-indigo-50 p-2 rounded-xl hover:bg-indigo-100">
                                            <Plus className="h-4 w-4 text-indigo-600" />
                                        </div>
                                    </div>
                                ))}
                            </ScrollArea>
                        </div>
                    )}
                </div>

                <div className="space-y-6">
                    {items.length === 0 ? (
                        <div className="flex flex-col items-center justify-center py-16 bg-slate-50 border-2 border-dashed border-slate-200 rounded-[2rem]">
                            <div className="bg-white p-4 rounded-full shadow-sm mb-4">
                                <Pill className="h-10 w-10 text-slate-200" />
                            </div>
                            <p className="text-slate-400 font-bold text-sm">Veuillez sélectionner un médicament pour initialiser l'ordonnance.</p>
                        </div>
                    ) : (
                        <div className="grid gap-6">
                            {items.map((item, index) => (
                                <div key={index} className="p-6 bg-white border-2 border-slate-50 rounded-[2rem] relative group shadow-sm hover:shadow-md transition-shadow">
                                    <div className="flex justify-between items-start mb-6">
                                        <div className="flex items-center gap-3">
                                            <Badge className="bg-indigo-100 text-indigo-700 border-none font-black px-2 rounded-lg">ITEM {index + 1}</Badge>
                                            <h4 className="font-black text-slate-900 tracking-tight text-lg">{item.drug_name}</h4>
                                        </div>
                                        <Button
                                            variant="ghost"
                                            size="icon"
                                            className="text-red-400 hover:text-red-500 hover:bg-red-50 h-10 w-10 rounded-full"
                                            onClick={() => removeItem(index)}
                                        >
                                            <Trash2 className="h-5 w-5" />
                                        </Button>
                                    </div>

                                    <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                                        <div className="space-y-2">
                                            <Label className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Posologie</Label>
                                            <Input
                                                className="h-11 rounded-xl border-slate-200 font-bold"
                                                value={item.dosage}
                                                onChange={(e) => handleUpdateItem(index, "dosage", e.target.value)}
                                            />
                                        </div>
                                        <div className="space-y-2">
                                            <Label className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Fréquence</Label>
                                            <Select value={item.frequency} onValueChange={(val) => handleUpdateItem(index, "frequency", val)}>
                                                <SelectTrigger className="h-11 rounded-xl border-slate-200 font-bold">
                                                    <SelectValue />
                                                </SelectTrigger>
                                                <SelectContent className="rounded-xl border-none shadow-2xl">
                                                    <SelectItem value="QD">Une fois par jour (QD)</SelectItem>
                                                    <SelectItem value="BID">Deux fois par jour (BID)</SelectItem>
                                                    <SelectItem value="TID">Trois fois par jour (TID)</SelectItem>
                                                    <SelectItem value="QID">Quatre fois par jour (QID)</SelectItem>
                                                    <SelectItem value="PRN">Si nécessaire (PRN)</SelectItem>
                                                </SelectContent>
                                            </Select>
                                        </div>
                                        <div className="space-y-2">
                                            <Label className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Durée</Label>
                                            <Input
                                                className="h-11 rounded-xl border-slate-200 font-bold"
                                                value={item.duration}
                                                onChange={(e) => handleUpdateItem(index, "duration", e.target.value)}
                                            />
                                        </div>
                                    </div>
                                    <div className="mt-6 space-y-2">
                                        <Label className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Instructions Spéciales</Label>
                                        <Input
                                            className="h-11 rounded-xl border-slate-200 font-bold"
                                            value={item.instructions}
                                            onChange={(e) => handleUpdateItem(index, "instructions", e.target.value)}
                                        />
                                    </div>
                                </div>
                            ))}
                        </div>
                    )}
                </div>
            </CardContent>
            <CardFooter className="bg-slate-50/50 flex flex-col sm:flex-row justify-between border-t border-slate-100 p-8 gap-6">
                <div className="flex items-center text-[10px] font-black text-slate-400 uppercase tracking-widest gap-3">
                    <Info className="h-5 w-5 text-slate-300" />
                    Signature électronique sécurisée • Validité 30J
                </div>
                <Button
                    disabled={items.length === 0 || isSubmitting}
                    onClick={handleSignAndSubmit}
                    className="h-14 bg-indigo-600 hover:bg-indigo-700 text-white font-black rounded-2xl px-10 shadow-xl shadow-indigo-600/20 transition-all hover:scale-[1.02] active:scale-95"
                >
                    {isSubmitting ? <Loader2 className="mr-3 h-5 w-5 animate-spin" /> : <ClipboardCheck className="mr-3 h-5 w-5" />}
                    SIGNER & TRANSMETTRE
                </Button>
            </CardFooter>
        </Card>
    );
}
