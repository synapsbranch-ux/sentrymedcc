import { Sparkles } from "lucide-react";
import { PulsatingButton } from "@/components/ui/pulsating-button";

interface AIFloatingToggleProps {
    onClick?: () => void;
    isOpen?: boolean;
}

export function AIFloatingToggle({ onClick, isOpen = false }: AIFloatingToggleProps) {
    return (
        <div className="fixed bottom-6 right-6 z-50">
            <PulsatingButton
                onClick={onClick}
                className={`
          h-14 w-14 rounded-full shadow-xl
          flex items-center justify-center
          ${isOpen ? "bg-muted text-muted-foreground" : "bg-primary text-primary-foreground"}
          transition-all duration-300
          hover:scale-110
        `}
                pulseColor={isOpen ? "transparent" : "hsl(var(--primary))"}
            >
                <Sparkles className="h-6 w-6" />
            </PulsatingButton>
        </div>
    );
}
