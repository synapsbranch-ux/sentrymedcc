import { useState, useEffect } from "react";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Search, UserPlus, Filter, Loader2 } from "lucide-react";
import { useNavigate, useParams } from "react-router-dom";
import { EditPatientModal, CreatePatientModal } from "./patient-modals";
import { getPatients } from "@/services/patients";
import type { Patient } from "@/services/patients";
import { PermissionGate } from "@/components/common/PermissionGate";
import { toast } from "sonner";

export function PatientTable() {
  const [search, setSearch] = useState("");
  const [patients, setPatients] = useState<Patient[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [editingPatient, setEditingPatient] = useState<Patient | null>(null);
  const [isCreating, setIsCreating] = useState(false);
  const navigate = useNavigate();
  const { slug } = useParams<{ slug: string }>();

  useEffect(() => {
    fetchPatients();
  }, [search]);

  const fetchPatients = async () => {
    setIsLoading(true);
    try {
      const data = await getPatients({ search });
      setPatients(data);
    } catch (err) {
      toast.error("Échec du chargement des patients");
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="space-y-4 p-6">
      <div className="flex items-center justify-between">
        <div className="space-y-1">
          <h2 className="text-2xl font-bold tracking-tight">Répertoire des Patients</h2>
          <p className="text-muted-foreground font-medium">
            Gérez et consultez les dossiers médicaux des patients.
          </p>
        </div>
        <PermissionGate permission="patients:create">
          <Button
            className="bg-primary hover:bg-primary/90 font-bold"
            onClick={() => setIsCreating(true)}
          >
            <UserPlus className="mr-2 h-4 w-4" />
            Nouveau Patient
          </Button>
        </PermissionGate>
      </div>

      <div className="flex items-center gap-2">
        <div className="relative flex-1 max-w-sm">
          <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
          <Input
            placeholder="Rechercher par nom ou MRN..."
            className="pl-8 h-10 border-slate-200 focus:border-primary focus:ring-primary/20"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>
        <Button variant="outline" size="icon" className="h-10 w-10 border-slate-200">
          <Filter className="h-4 w-4" />
        </Button>
      </div>

      <div className="rounded-2xl border bg-white shadow-sm overflow-hidden border-slate-200">
        <Table>
          <TableHeader className="bg-slate-50/50">
            <TableRow className="hover:bg-transparent border-b border-slate-200">
              <TableHead className="w-[120px] font-bold text-slate-700">MRN</TableHead>
              <TableHead className="font-bold text-slate-700">Nom Complet</TableHead>
              <TableHead className="font-bold text-slate-700">Date de Naissance</TableHead>
              <TableHead className="font-bold text-slate-700">Sexe</TableHead>
              <TableHead className="font-bold text-slate-700">Téléphone</TableHead>
              <TableHead className="text-right font-bold text-slate-700">Actions</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {isLoading ? (
              <TableRow>
                <TableCell colSpan={6} className="h-32 text-center text-muted-foreground">
                  <div className="flex items-center justify-center gap-2">
                    <Loader2 className="h-5 w-5 animate-spin text-primary" />
                    Chargement des dossiers SentryMed...
                  </div>
                </TableCell>
              </TableRow>
            ) : patients.length > 0 ? (
              patients.map((patient) => (
                <TableRow
                  key={patient.id}
                  className="cursor-pointer hover:bg-slate-50/50 transition-colors border-b border-slate-100 last:border-0"
                  onClick={() => navigate(`/${slug}/patients/${patient.id}`)}
                >
                  <TableCell className="font-mono text-xs font-bold text-primary">{patient.mrn}</TableCell>
                  <TableCell>
                    <div className="font-bold text-slate-800">{patient.first_name} {patient.last_name}</div>
                    <div className="text-xs text-slate-500 font-medium">{patient.email}</div>
                  </TableCell>
                  <TableCell className="text-slate-600 font-medium">{patient.date_of_birth}</TableCell>
                  <TableCell>
                    <Badge variant="outline" className="capitalize text-xs font-semibold px-2 py-0 border-slate-200 bg-slate-50">
                      {patient.gender === "male" ? "Masculin" : patient.gender === "female" ? "Féminin" : patient.gender}
                    </Badge>
                  </TableCell>
                  <TableCell className="text-slate-600 font-medium">{patient.phone}</TableCell>
                  <TableCell className="text-right" onClick={(e) => e.stopPropagation()}>
                    <div className="flex justify-end gap-2">
                      <PermissionGate permission="patients:update">
                        <Button
                          variant="ghost"
                          size="sm"
                          className="font-bold text-primary hover:text-primary hover:bg-primary/5"
                          onClick={() => setEditingPatient(patient)}
                        >
                          Modifier
                        </Button>
                      </PermissionGate>
                      <Button
                        variant="outline"
                        size="sm"
                        className="font-bold border-slate-200 hover:bg-slate-50"
                        onClick={() => navigate(`/${slug}/patients/${patient.id}`)}
                      >
                        Consulter
                      </Button>
                    </div>
                  </TableCell>
                </TableRow>
              ))
            ) : (
              <TableRow>
                <TableCell colSpan={6} className="h-32 text-center text-slate-500 font-medium italic">
                  Aucun patient trouvé correspondant à vos critères.
                </TableCell>
              </TableRow>
            )}
          </TableBody>
        </Table>
      </div>

      <CreatePatientModal
        open={isCreating}
        onOpenChange={setIsCreating}
        onSuccess={fetchPatients}
      />

      <EditPatientModal
        patient={editingPatient ?? undefined}
        open={editingPatient !== null}
        onOpenChange={(open) => {
          if (!open) setEditingPatient(null);
        }}
        onSuccess={fetchPatients}
      />
    </div>
  );
}
