import { useState, useEffect } from "react";
import { Mic, MicOff, Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

type VoiceState = "idle" | "recording" | "processing";

interface AIVoiceButtonProps {
    onTranscript?: (text: string) => void;
    className?: string;
}

export function AIVoiceButton({ onTranscript, className }: AIVoiceButtonProps) {
    const [state, setState] = useState<VoiceState>("idle");
    const [visualizerBars, setVisualizerBars] = useState([0.3, 0.5, 0.7, 0.5, 0.3]);

    // Simulate voice visualization
    useEffect(() => {
        if (state !== "recording") return;

        const interval = setInterval(() => {
            setVisualizerBars([
                Math.random() * 0.5 + 0.2,
                Math.random() * 0.8 + 0.2,
                Math.random() * 1,
                Math.random() * 0.8 + 0.2,
                Math.random() * 0.5 + 0.2,
            ]);
        }, 100);

        return () => clearInterval(interval);
    }, [state]);

    const handleClick = () => {
        if (state === "idle") {
            setState("recording");
            // Simulate recording for 3 seconds
            setTimeout(() => {
                setState("processing");
                // Simulate processing for 1.5 seconds
                setTimeout(() => {
                    setState("idle");
                    onTranscript?.("Vérifier les résultats de laboratoire du patient Marie Joseph");
                }, 1500);
            }, 3000);
        } else if (state === "recording") {
            setState("processing");
            setTimeout(() => {
                setState("idle");
                onTranscript?.("Commande vocale annulée");
            }, 500);
        }
    };

    return (
        <div className={cn("relative", className)}>
            {/* Pulsing ring effect during recording */}
            {state === "recording" && (
                <>
                    <div className="absolute inset-0 rounded-full bg-red-500/20 animate-ping" />
                    <div className="absolute inset-[-4px] rounded-full border-2 border-red-500/50 animate-pulse" />
                </>
            )}

            <Button
                variant={state === "recording" ? "destructive" : "outline"}
                size="icon"
                onClick={handleClick}
                disabled={state === "processing"}
                className={cn(
                    "relative h-12 w-12 rounded-full transition-all",
                    state === "recording" && "bg-red-500 hover:bg-red-600",
                    state === "processing" && "opacity-70"
                )}
            >
                {state === "idle" && <Mic className="h-5 w-5" />}
                {state === "recording" && <MicOff className="h-5 w-5 animate-pulse" />}
                {state === "processing" && <Loader2 className="h-5 w-5 animate-spin" />}
            </Button>

            {/* Voice visualizer during recording */}
            {state === "recording" && (
                <div className="absolute -bottom-8 left-1/2 -translate-x-1/2 flex items-end gap-0.5 h-4">
                    {visualizerBars.map((height, i) => (
                        <div
                            key={i}
                            className="w-1 bg-red-500 rounded-full transition-all duration-100"
                            style={{ height: `${height * 100}%` }}
                        />
                    ))}
                </div>
            )}

            {/* State label */}
            <span className={cn(
                "absolute -bottom-6 left-1/2 -translate-x-1/2 text-[10px] font-medium whitespace-nowrap",
                state === "recording" ? "text-red-500" : "text-muted-foreground"
            )}>
                {state === "idle" && "Appuyer pour parler"}
                {state === "recording" && "Écoute..."}
                {state === "processing" && "Traitement..."}
            </span>
        </div>
    );
}
