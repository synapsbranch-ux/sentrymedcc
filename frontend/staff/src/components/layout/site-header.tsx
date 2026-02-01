import { Separator } from "@/components/ui/separator";
import { SidebarTrigger } from "@/components/ui/sidebar";
import { useLocation } from "react-router-dom";

export function SiteHeader() {
    const location = useLocation();

    const getTitle = () => {
        const path = location.pathname;
        if (path === "/" || path === "/dashboard") return "Tableau de Bord";
        if (path.includes("patients")) return "Dossiers Patients";
        if (path.includes("agenda")) return "Agenda & Rendez-vous";
        if (path.includes("encounters")) return "Consultations";
        if (path.includes("prescriptions")) return "Prescriptions";
        if (path.includes("pharmacy")) return "Gestion Pharmacie";
        if (path.includes("lab")) return "Laboratoire";
        if (path.includes("billing")) return "Facturation";
        if (path.includes("ai")) return "Assistant IA Clinique";
        return "Portail SentryMed";
    };

    return (
        <header className="sticky top-0 z-30 flex h-14 shrink-0 items-center gap-2 border-b bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/60 px-4 transition-[width,height] ease-linear">
            <div className="flex flex-1 items-center gap-2">
                <SidebarTrigger className="-ml-1" />
                <Separator
                    orientation="vertical"
                    className="mx-2 h-4"
                />
                <h1 className="text-sm font-semibold tracking-tight text-foreground/90">{getTitle()}</h1>
            </div>

            <div className="flex items-center gap-4">
                {/* We can add notifications or status indicators here later */}
                <div className="flex items-center gap-2 px-2 py-1 rounded-full bg-primary/5 border border-primary/10">
                    <div className="h-2 w-2 rounded-full bg-green-500 animate-pulse" />
                    <span className="text-[10px] font-medium text-primary uppercase tracking-wider">Connecté</span>
                </div>
            </div>
        </header>
    );
}
