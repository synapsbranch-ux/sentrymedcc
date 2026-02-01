import { LabOrdersList } from "@/components/laboratory/lab-orders-list";
import { BlurFade } from "@/components/ui/blur-fade";
import { Separator } from "@/components/ui/separator";
import { FlaskConical } from "lucide-react";

export default function LaboratoryPage() {
    return (
        <BlurFade delay={0.1} inView>
            <div className="p-6 space-y-6">
                <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
                    <div>
                        <h2 className="text-2xl font-bold tracking-tight">Gestion du Laboratoire</h2>
                        <p className="text-muted-foreground">Suivez les prélèvements et saisissez les résultats d'analyses.</p>
                    </div>
                    <div className="flex items-center gap-2 bg-primary/10 px-4 py-2 rounded-lg border border-primary/20">
                        <FlaskConical className="h-5 w-5 text-primary" />
                        <span className="font-bold text-primary">Lab Tech Portal</span>
                    </div>
                </div>
                <Separator className="bg-primary/10" />
                <LabOrdersList />
            </div>
        </BlurFade>
    );
}
