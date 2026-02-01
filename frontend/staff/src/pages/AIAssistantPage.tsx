import { AIPanel } from "@/components/ai/ai-panel";
import { AIFloatingToggle } from "@/components/ai/ai-floating-toggle";
import { BlurFade } from "@/components/ui/blur-fade";
import { useState } from "react";

export default function AIAssistantPage() {
    const [isPanelOpen, setIsPanelOpen] = useState(true);

    return (
        <BlurFade delay={0.1} inView>
            <div className="p-6 h-[calc(100vh-80px)]">
                <AIPanel
                    isOpen={isPanelOpen}
                    onClose={() => setIsPanelOpen(false)}
                />
            </div>

            {!isPanelOpen && (
                <AIFloatingToggle
                    isOpen={isPanelOpen}
                    onClick={() => setIsPanelOpen(true)}
                />
            )}
        </BlurFade>
    );
}
