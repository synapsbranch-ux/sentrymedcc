import { useState } from "react";
import {
    Bot,
    Send,
    Mic,
    Sparkles,
    X,
    Plus
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { ChatContainerRoot, ChatContainerContent, ChatContainerScrollAnchor } from "@/components/ui/chat-container";
import { Message, MessageAvatar, MessageContent } from "@/components/ui/message";
import { PromptInput, PromptInputTextarea, PromptInputActions, PromptInputAction } from "@/components/ui/prompt-input";
import { PromptSuggestion } from "@/components/ui/prompt-suggestion";
import { ScrollArea } from "@/components/ui/scroll-area";
import { toast } from "sonner";
import api from "@/lib/api";
import { useAuth } from "@/contexts/AuthContext";

interface AIMessage {
    role: "user" | "assistant";
    content: string;
}

interface AIPanelProps {
    isOpen?: boolean;
    onClose?: () => void;
}

const roleSuggestions: Record<string, string[]> = {
    doctor: [
        "Trouver un patient",
        "Vérifier les interactions médicamenteuses",
        "Résultats de laboratoire en attente",
        "Générer un résumé clinique"
    ],
    nurse: [
        "Patients en attente de triage",
        "Signes vitaux anormaux",
        "Médicaments à administrer",
        "Alertes critiques"
    ],
    pharmacist: [
        "Stock critique",
        "Ordonnances en attente",
        "Vérifier les allergies patient",
        "Historique des dispensations"
    ],
    default: [
        "Comment puis-je aider?",
        "Trouver un patient",
        "Résultats en attente",
        "Alertes du jour"
    ]
};

export function AIPanel({ isOpen = true, onClose }: AIPanelProps) {
    const [messages, setMessages] = useState<AIMessage[]>([]);
    const [inputValue, setInputValue] = useState("");
    const [isLoading, setIsLoading] = useState(false);
    const { user } = useAuth();
    const roleKey = user?.role?.code?.toLowerCase() || "default";
    const suggestions = roleSuggestions[roleKey] || roleSuggestions.default;

    const handleSubmit = async () => {
        if (!inputValue.trim() || isLoading) return;

        const userMessage: AIMessage = { role: "user", content: inputValue };
        const updatedMessages = [...messages, userMessage];
        setMessages(updatedMessages);
        setInputValue("");
        setIsLoading(true);

        try {
            const history = messages.map((m) => ({
                role: m.role === "assistant" ? "model" : "user",
                content: m.content,
            }));

            const response = await api.post("/agent/chat", {
                message: inputValue,
                history,
            });

            const aiResponse: AIMessage = {
                role: "assistant",
                content: response.data.response,
            };
            setMessages([...updatedMessages, aiResponse]);
        } catch (err: any) {
            const errMsg = err?.response?.data?.detail || "L'assistant est temporairement indisponible.";
            toast.error(errMsg);
            const errorResponse: AIMessage = {
                role: "assistant",
                content: `⚠️ Erreur: ${errMsg}`,
            };
            setMessages([...updatedMessages, errorResponse]);
        } finally {
            setIsLoading(false);
        }
    };

    const handleSuggestionClick = (suggestion: string) => {
        setInputValue(suggestion);
    };

    const handleNewChat = () => {
        setMessages([]);
    };

    if (!isOpen) return null;

    return (
        <div className="flex flex-col h-full bg-background rounded-xl border shadow-lg overflow-hidden">
            {/* Header */}
            <div className="flex items-center justify-between p-4 border-b bg-gradient-to-r from-primary/5 to-primary/10">
                <div className="flex items-center gap-3">
                    <div className="h-10 w-10 rounded-full bg-primary/10 flex items-center justify-center">
                        <Sparkles className="h-5 w-5 text-primary" />
                    </div>
                    <div>
                        <h3 className="font-bold text-sm">Assistant SentryMed AI</h3>
                        <p className="text-[10px] text-muted-foreground">Propulsé par LLM clinique</p>
                    </div>
                </div>
                <div className="flex items-center gap-2">
                    <Button variant="ghost" size="icon" onClick={handleNewChat} className="h-8 w-8">
                        <Plus className="h-4 w-4" />
                    </Button>
                    {onClose && (
                        <Button variant="ghost" size="icon" onClick={onClose} className="h-8 w-8">
                            <X className="h-4 w-4" />
                        </Button>
                    )}
                </div>
            </div>

            {/* Messages Area */}
            <ChatContainerRoot className="flex-1 p-4">
                <ChatContainerContent className="gap-4">
                    {messages.length === 0 ? (
                        <div className="flex flex-col items-center justify-center h-full py-12 text-center">
                            <div className="h-16 w-16 rounded-full bg-primary/10 flex items-center justify-center mb-4">
                                <Bot className="h-8 w-8 text-primary" />
                            </div>
                            <h4 className="font-bold text-lg mb-2">Bonjour, Dr. Smith</h4>
                            <p className="text-sm text-muted-foreground max-w-xs">
                                Je suis votre assistant clinique. Posez-moi des questions sur vos patients,
                                médicaments, ou résultats de laboratoire.
                            </p>
                        </div>
                    ) : (
                        messages.map((msg, idx) => (
                            <Message key={idx} className={msg.role === "user" ? "flex-row-reverse" : ""}>
                                <MessageAvatar
                                    src={msg.role === "assistant" ? "/ai-avatar.png" : "/user-avatar.png"}
                                    alt={msg.role}
                                    fallback={msg.role === "assistant" ? "AI" : "U"}
                                    className={msg.role === "assistant" ? "bg-primary/10" : "bg-muted"}
                                />
                                <MessageContent
                                    markdown={msg.role === "assistant"}
                                    className={msg.role === "user"
                                        ? "bg-primary text-primary-foreground"
                                        : "bg-muted/50 max-w-[85%]"
                                    }
                                >
                                    {msg.content}
                                </MessageContent>
                            </Message>
                        ))
                    )}

                    {isLoading && (
                        <Message>
                            <MessageAvatar src="/ai-avatar.png" alt="AI" fallback="AI" className="bg-primary/10" />
                            <MessageContent className="bg-muted/50">
                                <div className="flex items-center gap-2">
                                    <div className="flex gap-1">
                                        <span className="h-2 w-2 rounded-full bg-primary/50 animate-pulse" />
                                        <span className="h-2 w-2 rounded-full bg-primary/50 animate-pulse delay-75" />
                                        <span className="h-2 w-2 rounded-full bg-primary/50 animate-pulse delay-150" />
                                    </div>
                                    <span className="text-xs text-muted-foreground">Réflexion en cours...</span>
                                </div>
                            </MessageContent>
                        </Message>
                    )}

                    <ChatContainerScrollAnchor />
                </ChatContainerContent>
            </ChatContainerRoot>

            {/* Suggestions Bar */}
            {messages.length === 0 && (
                <div className="px-4 pb-2">
                    <ScrollArea className="whitespace-nowrap">
                        <div className="flex gap-2 pb-2">
                            {suggestions.map((s, i) => (
                                <PromptSuggestion key={i} onClick={() => handleSuggestionClick(s)}>
                                    {s}
                                </PromptSuggestion>
                            ))}
                        </div>
                    </ScrollArea>
                </div>
            )}

            {/* Input Area */}
            <div className="p-4 border-t bg-muted/30">
                <PromptInput
                    value={inputValue}
                    onValueChange={setInputValue}
                    onSubmit={handleSubmit}
                    isLoading={isLoading}
                    className="bg-background"
                >
                    <PromptInputTextarea placeholder="Posez une question à l'assistant..." />
                    <PromptInputActions className="justify-between pt-2">
                        <PromptInputAction tooltip="Mode vocal">
                            <Button variant="ghost" size="icon" className="h-8 w-8">
                                <Mic className="h-4 w-4" />
                            </Button>
                        </PromptInputAction>
                        <PromptInputAction tooltip="Envoyer">
                            <Button
                                size="icon"
                                className="h-8 w-8 bg-primary"
                                onClick={handleSubmit}
                                disabled={isLoading || !inputValue.trim()}
                            >
                                <Send className="h-4 w-4" />
                            </Button>
                        </PromptInputAction>
                    </PromptInputActions>
                </PromptInput>
            </div>
        </div>
    );
}
