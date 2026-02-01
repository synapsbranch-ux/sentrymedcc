import { User, Stethoscope, X } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

interface AIContextBadgeProps {
    patient?: {
        id: string;
        name: string;
        age?: number;
    };
    encounter?: {
        id: string;
        type: string;
    };
    onClear?: () => void;
    className?: string;
}

export function AIContextBadge({ patient, encounter, onClear, className }: AIContextBadgeProps) {
    if (!patient && !encounter) {
        return null;
    }

    return (
        <div className={cn(
            "flex items-center gap-2 px-3 py-2 rounded-lg bg-primary/5 border border-primary/20",
            className
        )}>
            <div className="flex items-center gap-2 text-sm">
                <span className="text-muted-foreground">Contexte:</span>

                {patient && (
                    <Badge variant="outline" className="bg-blue-500/10 text-blue-700 border-blue-500/20 gap-1">
                        <User className="h-3 w-3" />
                        {patient.name}
                        {patient.age && <span className="text-muted-foreground">({patient.age} ans)</span>}
                    </Badge>
                )}

                {encounter && (
                    <Badge variant="outline" className="bg-green-500/10 text-green-700 border-green-500/20 gap-1">
                        <Stethoscope className="h-3 w-3" />
                        {encounter.type}
                    </Badge>
                )}
            </div>

            {onClear && (
                <Button
                    variant="ghost"
                    size="icon"
                    className="h-6 w-6 ml-auto"
                    onClick={onClear}
                >
                    <X className="h-3 w-3" />
                </Button>
            )}
        </div>
    );
}
