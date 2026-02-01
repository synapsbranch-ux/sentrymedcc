import { Bell, Clock, AlertTriangle, CheckCircle, Info } from "lucide-react";
import { AnimatedList } from "@/components/ui/animated-list";
import { cn } from "@/lib/utils";

interface Notification {
    id: string;
    type: "info" | "success" | "warning" | "alert";
    title: string;
    description: string;
    time: string;
    read: boolean;
}

const MOCK_NOTIFICATIONS: Notification[] = [
    {
        id: "1",
        type: "alert",
        title: "Résultat Critique",
        description: "Troponine élevée pour Paul Antoine",
        time: "Il y a 2 min",
        read: false,
    },
    {
        id: "2",
        type: "warning",
        title: "Stock Faible",
        description: "Amoxicilline 500mg - 15 unités restantes",
        time: "Il y a 10 min",
        read: false,
    },
    {
        id: "3",
        type: "success",
        title: "Paiement Reçu",
        description: "Marie Jean-Baptiste - 5,000 HTG",
        time: "Il y a 15 min",
        read: false,
    },
    {
        id: "4",
        type: "info",
        title: "Nouveau RDV",
        description: "Jean Pierre demain à 09:00",
        time: "Il y a 30 min",
        read: true,
    },
    {
        id: "5",
        type: "info",
        title: "Résultats Disponibles",
        description: "Bilan lipidique pour Georges Fils-Aimé",
        time: "Il y a 1h",
        read: true,
    },
];

const typeStyles = {
    info: {
        icon: Info,
        bg: "bg-blue-500/10",
        text: "text-blue-600",
        border: "border-blue-500/20",
    },
    success: {
        icon: CheckCircle,
        bg: "bg-green-500/10",
        text: "text-green-600",
        border: "border-green-500/20",
    },
    warning: {
        icon: AlertTriangle,
        bg: "bg-amber-500/10",
        text: "text-amber-600",
        border: "border-amber-500/20",
    },
    alert: {
        icon: Bell,
        bg: "bg-red-500/10",
        text: "text-red-600",
        border: "border-red-500/20",
    },
};

function NotificationItem({ notification }: { notification: Notification }) {
    const style = typeStyles[notification.type];
    const Icon = style.icon;

    return (
        <div
            className={cn(
                "flex items-start gap-3 p-3 rounded-lg border transition-colors cursor-pointer",
                notification.read ? "bg-muted/30" : "bg-card hover:bg-muted/50",
                style.border
            )}
        >
            <div className={cn("p-2 rounded-full", style.bg)}>
                <Icon className={cn("h-4 w-4", style.text)} />
            </div>
            <div className="flex-1 min-w-0">
                <div className="flex items-center justify-between gap-2">
                    <p className={cn(
                        "font-medium text-sm truncate",
                        !notification.read && "font-semibold"
                    )}>
                        {notification.title}
                    </p>
                    {!notification.read && (
                        <span className="w-2 h-2 rounded-full bg-primary flex-shrink-0" />
                    )}
                </div>
                <p className="text-sm text-muted-foreground truncate">
                    {notification.description}
                </p>
                <p className="text-xs text-muted-foreground mt-1 flex items-center gap-1">
                    <Clock className="h-3 w-3" />
                    {notification.time}
                </p>
            </div>
        </div>
    );
}

interface NotificationListProps {
    notifications?: Notification[];
    className?: string;
}

export function NotificationList({ notifications = MOCK_NOTIFICATIONS, className }: NotificationListProps) {
    return (
        <div className={cn("relative overflow-hidden", className)}>
            <AnimatedList delay={1500}>
                {notifications.map((notification) => (
                    <NotificationItem key={notification.id} notification={notification} />
                ))}
            </AnimatedList>
        </div>
    );
}
