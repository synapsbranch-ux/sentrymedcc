import { PatientTable } from "@/components/patients/patient-table";
import { BlurFade } from "@/components/ui/blur-fade";

export default function PatientsPage() {
    return (
        <BlurFade delay={0.1} inView>
            <div className="flex-1">
                <PatientTable />
            </div>
        </BlurFade>
    );
}
