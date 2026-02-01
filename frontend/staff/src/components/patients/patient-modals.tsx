import { useState, useEffect } from "react";
import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogFooter,
    DialogHeader,
    DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue
} from "@/components/ui/select";
import { toast } from "sonner";
import { Save, X, Loader2 } from "lucide-react";
import { createPatient, updatePatient } from "@/services/patients";
import type { Patient } from "@/services/patients";

interface PatientModalProps {
    patient?: Patient;
    onSuccess?: () => void;
    open?: boolean;
    onOpenChange?: (open: boolean) => void;
}

export function CreatePatientModal({ open, onOpenChange, onSuccess }: PatientModalProps) {
    const [isSubmitting, setIsSubmitting] = useState(false);
    const [formData, setFormData] = useState({
        first_name: "",
        last_name: "",
        date_of_birth: "",
        gender: "",
        phone: "",
        email: "",
    });

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        setIsSubmitting(true);
        try {
            await createPatient(formData);
            toast.success("Nouveau patient créé avec succès");
            onSuccess?.();
            onOpenChange?.(false);
            setFormData({ first_name: "", last_name: "", date_of_birth: "", gender: "", phone: "", email: "" });
        } catch (err: any) {
            toast.error(err.response?.data?.detail || "Erreur lors de la création du patient");
        } finally {
            setIsSubmitting(false);
        }
    };

    return (
        <Dialog open={open} onOpenChange={onOpenChange}>
            <DialogContent className="sm:max-w-[550px] rounded-3xl border-none shadow-2xl">
                <form onSubmit={handleSubmit}>
                    <DialogHeader className="pb-4">
                        <DialogTitle className="text-2xl font-bold">Créer un Nouveau Dossier Patient</DialogTitle>
                        <DialogDescription className="text-slate-500 font-medium">
                            Initialisation du dossier médical SentryMed.
                        </DialogDescription>
                    </DialogHeader>
                    <div className="grid gap-5 py-6">
                        <div className="grid grid-cols-2 gap-4">
                            <div className="grid gap-2">
                                <Label htmlFor="firstName" className="font-semibold text-sm">Prénom</Label>
                                <Input
                                    id="firstName"
                                    placeholder="Jean"
                                    required
                                    className="h-11 rounded-xl"
                                    value={formData.first_name}
                                    onChange={(e) => setFormData({ ...formData, first_name: e.target.value })}
                                />
                            </div>
                            <div className="grid gap-2">
                                <Label htmlFor="lastName" className="font-semibold text-sm">Nom de famille</Label>
                                <Input
                                    id="lastName"
                                    placeholder="Pierre"
                                    required
                                    className="h-11 rounded-xl"
                                    value={formData.last_name}
                                    onChange={(e) => setFormData({ ...formData, last_name: e.target.value })}
                                />
                            </div>
                        </div>
                        <div className="grid grid-cols-2 gap-4">
                            <div className="grid gap-2">
                                <Label htmlFor="dob" className="font-semibold text-sm">Date de naissance</Label>
                                <Input
                                    id="dob"
                                    type="date"
                                    required
                                    className="h-11 rounded-xl"
                                    value={formData.date_of_birth}
                                    onChange={(e) => setFormData({ ...formData, date_of_birth: e.target.value })}
                                />
                            </div>
                            <div className="grid gap-2">
                                <Label htmlFor="gender" className="font-semibold text-sm">Genre</Label>
                                <Select
                                    required
                                    onValueChange={(val) => setFormData({ ...formData, gender: val })}
                                    value={formData.gender}
                                >
                                    <SelectTrigger id="gender" className="h-11 rounded-xl">
                                        <SelectValue placeholder="Sélectionner" />
                                    </SelectTrigger>
                                    <SelectContent>
                                        <SelectItem value="male">Masculin</SelectItem>
                                        <SelectItem value="female">Féminin</SelectItem>
                                        <SelectItem value="other">Autre</SelectItem>
                                    </SelectContent>
                                </Select>
                            </div>
                        </div>
                        <div className="grid gap-2">
                            <Label htmlFor="phone" className="font-semibold text-sm">Numéro de téléphone</Label>
                            <Input
                                id="phone"
                                placeholder="+509 XXXX-XXXX"
                                className="h-11 rounded-xl"
                                value={formData.phone}
                                onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
                            />
                        </div>
                        <div className="grid gap-2">
                            <Label htmlFor="email" className="font-semibold text-sm">Email (Optionnel)</Label>
                            <Input
                                id="email"
                                type="email"
                                placeholder="patient@email.com"
                                className="h-11 rounded-xl"
                                value={formData.email}
                                onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                            />
                        </div>
                    </div>
                    <DialogFooter className="gap-2 sm:gap-0 border-t pt-6">
                        <Button type="button" variant="outline" className="h-11 rounded-xl font-bold" onClick={() => onOpenChange?.(false)}>Annuler</Button>
                        <Button type="submit" disabled={isSubmitting} className="h-11 rounded-xl font-bold min-w-[140px]">
                            {isSubmitting ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <Save className="mr-2 h-4 w-4" />}
                            Enregistrer
                        </Button>
                    </DialogFooter>
                </form>
            </DialogContent>
        </Dialog>
    );
}

export function EditPatientModal({ patient, open, onOpenChange, onSuccess }: PatientModalProps) {
    const [isSubmitting, setIsSubmitting] = useState(false);
    const [formData, setFormData] = useState<Partial<Patient>>({});

    useEffect(() => {
        if (patient) {
            setFormData({
                first_name: patient.first_name,
                last_name: patient.last_name,
                phone: patient.phone,
                email: patient.email,
            });
        }
    }, [patient]);

    if (!patient) return null;

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        setIsSubmitting(true);
        try {
            await updatePatient(patient.id, formData);
            toast.success("Dossier patient mis à jour");
            onSuccess?.();
            onOpenChange?.(false);
        } catch (err: any) {
            toast.error(err.response?.data?.detail || "Erreur lors de la mise à jour");
        } finally {
            setIsSubmitting(false);
        }
    };

    return (
        <Dialog open={open} onOpenChange={onOpenChange}>
            <DialogContent className="sm:max-w-[550px] rounded-3xl border-none shadow-2xl">
                <form onSubmit={handleSubmit}>
                    <DialogHeader className="pb-4">
                        <DialogTitle className="text-2xl font-bold">Modifier le Dossier</DialogTitle>
                        <DialogDescription className="text-slate-500 font-medium">
                            Mise à jour des informations pour {patient.first_name} {patient.last_name}
                        </DialogDescription>
                    </DialogHeader>
                    <div className="grid gap-5 py-6">
                        <div className="grid grid-cols-2 gap-4">
                            <div className="grid gap-2">
                                <Label htmlFor="edit-first-name" className="font-semibold text-sm">Prénom</Label>
                                <Input
                                    id="edit-first-name"
                                    className="h-11 rounded-xl"
                                    value={formData.first_name || ""}
                                    onChange={(e) => setFormData({ ...formData, first_name: e.target.value })}
                                    required
                                />
                            </div>
                            <div className="grid gap-2">
                                <Label htmlFor="edit-last-name" className="font-semibold text-sm">Nom</Label>
                                <Input
                                    id="edit-last-name"
                                    className="h-11 rounded-xl"
                                    value={formData.last_name || ""}
                                    onChange={(e) => setFormData({ ...formData, last_name: e.target.value })}
                                    required
                                />
                            </div>
                        </div>
                        <div className="grid grid-cols-2 gap-4">
                            <div className="grid gap-2">
                                <Label htmlFor="edit-phone" className="font-semibold text-sm">Téléphone</Label>
                                <Input
                                    id="edit-phone"
                                    className="h-11 rounded-xl"
                                    value={formData.phone || ""}
                                    onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
                                    required
                                />
                            </div>
                            <div className="grid gap-2">
                                <Label htmlFor="edit-email" className="font-semibold text-sm">E-mail</Label>
                                <Input
                                    id="edit-email"
                                    type="email"
                                    className="h-11 rounded-xl"
                                    value={formData.email || ""}
                                    onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                                />
                            </div>
                        </div>
                    </div>
                    <DialogFooter className="gap-2 sm:gap-0 border-t pt-6">
                        <Button type="button" variant="outline" className="h-11 rounded-xl font-bold" onClick={() => onOpenChange?.(false)}>
                            <X className="mr-2 h-4 w-4" />
                            Abandonner
                        </Button>
                        <Button type="submit" disabled={isSubmitting} className="h-11 rounded-xl font-bold min-w-[140px]">
                            {isSubmitting ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <Save className="mr-2 h-4 w-4" />}
                            Enregistrer
                        </Button>
                    </DialogFooter>
                </form>
            </DialogContent>
        </Dialog>
    );
}
