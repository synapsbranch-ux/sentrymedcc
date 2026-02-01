import { Routes, Route, Navigate, useParams } from "react-router-dom";
import { SidebarProvider, SidebarInset } from "@/components/ui/sidebar";
import { AppSidebar } from "@/components/layout/app-sidebar";
import { SiteHeader } from "@/components/layout/site-header";
import { useAuth } from "@/contexts/AuthContext";
import { lazy, Suspense } from "react";
import { PermissionGate } from "@/components/common/PermissionGate";

// Lazy load pages for performance
const PatientsPage = lazy(() => import("./PatientsPage"));
const PatientDetailPage = lazy(() => import("./PatientDetailPage"));
const AppointmentsPage = lazy(() => import("./AppointmentsPage"));
const EncountersPage = lazy(() => import("./EncountersPage"));
const EncounterDetailPage = lazy(() => import("./EncounterDetailPage"));
const LaboratoryPage = lazy(() => import("./LaboratoryPage"));
const PharmacyPage = lazy(() => import("./PharmacyPage"));
const BillingPage = lazy(() => import("./BillingPage"));
const AIAssistantPage = lazy(() => import("./AIAssistantPage"));

export default function DashboardPage() {
    const { user } = useAuth();
    const { slug } = useParams<{ slug: string }>();

    if (!user) return null;

    return (
        <SidebarProvider>
            <AppSidebar />
            <SidebarInset>
                <SiteHeader />
                <main className="flex-1 bg-muted/20 overflow-y-auto">
                    <Suspense fallback={<div className="flex h-full items-center justify-center p-12 text-muted-foreground animate-pulse font-medium">Initialisation du module SentryMed...</div>}>
                        <Routes>
                            {/* Dashboard Overview */}
                            <Route path="/" element={
                                <div className="p-8 space-y-4">
                                    <h1 className="text-3xl font-extrabold tracking-tight text-slate-900">
                                        Bonjour, {user.first_name}
                                    </h1>
                                    <p className="text-slate-500 max-w-2xl text-lg">
                                        Bienvenue sur votre portail clinique. Voici un aperçu de votre activité aujourd'hui.
                                    </p>

                                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 pt-8">
                                        <PermissionGate permission="appointments:list">
                                            <CardPlaceholder title="Agenda" description="7 rendez-vous prévus pour aujourd'hui." />
                                        </PermissionGate>

                                        <PermissionGate permission="lab:orders:view">
                                            <CardPlaceholder title="Laboratoire" description="4 résultats critiques en attente de validation." />
                                        </PermissionGate>

                                        <PermissionGate permission="prescriptions:view">
                                            <CardPlaceholder title="Pharmacie" description="12 prescriptions prêtes pour délivrance." />
                                        </PermissionGate>
                                    </div>
                                </div>
                            } />

                            {/* Patient Flow */}
                            <Route path="/patients" element={<PatientsPage />} />
                            <Route path="/patients/:id" element={<PatientDetailPage />} />
                            <Route path="/appointments" element={<AppointmentsPage />} />

                            {/* Clinical Workflow */}
                            <Route path="/encounters" element={<EncountersPage />} />
                            <Route path="/encounters/new" element={<EncounterDetailPage />} />
                            <Route path="/encounters/:id" element={<EncounterDetailPage />} />

                            <Route path="/lab" element={<LaboratoryPage />} />
                            <Route path="/pharmacy" element={<PharmacyPage />} />

                            <Route path="/billing" element={<BillingPage />} />
                            <Route path="/ai" element={<AIAssistantPage />} />

                            {/* Fallback */}
                            <Route path="*" element={<Navigate to={`/${slug}/dashboard`} replace />} />
                        </Routes>
                    </Suspense>
                </main>
            </SidebarInset>
        </SidebarProvider>
    );
}

function CardPlaceholder({ title, description }: { title: string, description: string }) {
    return (
        <div className="rounded-2xl border bg-white p-6 shadow-sm border-slate-200 transition-all hover:shadow-md hover:border-primary/20">
            <h3 className="font-bold text-xl mb-2 text-slate-800">{title}</h3>
            <p className="text-sm text-slate-500 font-medium">{description}</p>
        </div>
    );
}
