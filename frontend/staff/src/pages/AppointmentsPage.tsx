import AgendaView from "@/components/appointments/agenda-view";
import { BlurFade } from "@/components/ui/blur-fade";

export default function AppointmentsPage() {
    return (
        <BlurFade delay={0.1} inView>
            <AgendaView />
        </BlurFade>
    );
}
