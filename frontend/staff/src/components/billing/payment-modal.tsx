import { useState } from "react";
import {
    CreditCard,
    Banknote,
    Smartphone,
    ShieldCheck
} from "lucide-react";
import {
    Dialog,
    DialogContent,
    DialogHeader,
    DialogTitle,
    DialogFooter,
    DialogDescription
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { toast } from "sonner";

interface PaymentModalProps {
    isOpen: boolean;
    onClose: () => void;
    invoiceId: string;
    patientName: string;
    balance: number;
}

export function PaymentModal({ isOpen, onClose, invoiceId, patientName, balance }: PaymentModalProps) {
    const [amount, setAmount] = useState(balance.toString());
    const [method, setMethod] = useState("cash");
    const [isProcessing, setIsProcessing] = useState(false);

    const handleSubmit = (e: React.FormEvent) => {
        e.preventDefault();
        setIsProcessing(true);

        // Simulate payment processing
        setTimeout(() => {
            setIsProcessing(false);
            toast.success("Paiement enregistré", {
                description: `Un montant de ${amount} USD a été appliqué à la facture ${invoiceId}.`
            });
            onClose();
        }, 1500);
    };

    return (
        <Dialog open={isOpen} onOpenChange={onClose}>
            <DialogContent className="sm:max-w-[500px]">
                <DialogHeader>
                    <DialogTitle className="flex items-center gap-2">
                        <CreditCard className="h-5 w-5 text-primary" />
                        Enregistrer un Paiement
                    </DialogTitle>
                    <DialogDescription>
                        Appliquez un paiement pour {patientName} (Facture {invoiceId}).
                    </DialogDescription>
                </DialogHeader>

                <form onSubmit={handleSubmit} className="space-y-6 pt-4">
                    <div className="bg-muted/30 p-4 rounded-lg flex justify-between items-center">
                        <span className="text-sm font-medium">Solde Restant</span>
                        <span className="text-xl font-bold text-red-600">{balance.toFixed(2)} USD</span>
                    </div>

                    <div className="space-y-4">
                        <div className="space-y-2">
                            <Label htmlFor="amount">Montant à payer (USD)</Label>
                            <Input
                                id="amount"
                                type="number"
                                step="0.01"
                                value={amount}
                                onChange={(e) => setAmount(e.target.value)}
                                className="text-lg font-mono font-bold"
                            />
                        </div>

                        <div className="space-y-3">
                            <Label>Mode de Paiement</Label>
                            <RadioGroup value={method} onValueChange={setMethod} className="grid grid-cols-2 gap-3">
                                <div>
                                    <RadioGroupItem value="cash" id="cash" className="peer sr-only" />
                                    <Label
                                        htmlFor="cash"
                                        className="flex flex-col items-center justify-between rounded-md border-2 border-muted bg-popover p-4 hover:bg-accent hover:text-accent-foreground peer-data-[state=checked]:border-primary [&:has([data-state=checked])]:border-primary cursor-pointer"
                                    >
                                        <Banknote className="mb-3 h-6 w-6" />
                                        Espèces
                                    </Label>
                                </div>
                                <div>
                                    <RadioGroupItem value="card" id="card" className="peer sr-only" />
                                    <Label
                                        htmlFor="card"
                                        className="flex flex-col items-center justify-between rounded-md border-2 border-muted bg-popover p-4 hover:bg-accent hover:text-accent-foreground peer-data-[state=checked]:border-primary [&:has([data-state=checked])]:border-primary cursor-pointer"
                                    >
                                        <CreditCard className="mb-3 h-6 w-6" />
                                        Carte
                                    </Label>
                                </div>
                                <div>
                                    <RadioGroupItem value="mobile" id="mobile" className="peer sr-only" />
                                    <Label
                                        htmlFor="mobile"
                                        className="flex flex-col items-center justify-between rounded-md border-2 border-muted bg-popover p-4 hover:bg-accent hover:text-accent-foreground peer-data-[state=checked]:border-primary [&:has([data-state=checked])]:border-primary cursor-pointer"
                                    >
                                        <Smartphone className="mb-3 h-6 w-6" />
                                        Mobile Money
                                    </Label>
                                </div>
                                <div>
                                    <RadioGroupItem value="insurance" id="insurance" className="peer sr-only" />
                                    <Label
                                        htmlFor="insurance"
                                        className="flex flex-col items-center justify-between rounded-md border-2 border-muted bg-popover p-4 hover:bg-accent hover:text-accent-foreground peer-data-[state=checked]:border-primary [&:has([data-state=checked])]:border-primary cursor-pointer"
                                    >
                                        <ShieldCheck className="mb-3 h-6 w-6" />
                                        Assurance
                                    </Label>
                                </div>
                            </RadioGroup>
                        </div>

                        <div className="space-y-2">
                            <Label htmlFor="ref">Référence de transaction (Optionnel)</Label>
                            <Input id="ref" placeholder="Ex: MONC-12345678" />
                        </div>
                    </div>

                    <DialogFooter className="pt-4">
                        <Button variant="outline" type="button" onClick={onClose} disabled={isProcessing}>
                            Annuler
                        </Button>
                        <Button type="submit" className="bg-primary flex-1" disabled={isProcessing}>
                            {isProcessing ? "Traitement..." : `Confirmer le Paiement`}
                        </Button>
                    </DialogFooter>
                </form>
            </DialogContent>
        </Dialog>
    );
}
