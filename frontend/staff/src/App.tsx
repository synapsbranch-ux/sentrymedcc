import React from 'react';
import { BrowserRouter as Router, Routes, Route, Navigate, useParams } from 'react-router-dom';
import { AuthProvider, useAuth } from '@/contexts/AuthContext';
import { BrandingProvider, useBranding } from '@/contexts/BrandingContext';
import LoginPage from '@/pages/LoginPage';
import DashboardPage from '@/pages/DashboardPage';
import PatientsPage from '@/pages/PatientsPage';
import PatientDetailPage from '@/pages/PatientDetailPage';
import AppointmentsPage from '@/pages/AppointmentsPage';
import EncountersPage from '@/pages/EncountersPage';
import EncounterDetailPage from '@/pages/EncounterDetailPage';
import LaboratoryPage from '@/pages/LaboratoryPage';
import PharmacyPage from '@/pages/PharmacyPage';
import BillingPage from '@/pages/BillingPage';
import PrescriptionsPage from '@/pages/PrescriptionsPage';
import AIAssistantPage from '@/pages/AIAssistantPage';
import { Toaster } from '@/components/ui/sonner';

function ProtectedRoute({ children }: { children: React.ReactNode }) {
  const { isAuthenticated, isLoading } = useAuth();
  const { slug } = useParams<{ slug: string }>();

  if (isLoading) {
    return <div className="flex h-screen items-center justify-center">Loading...</div>;
  }
  if (!isAuthenticated) {
    return <Navigate to={`/${slug}/login`} replace />;
  }
  return <>{children}</>;
}

function TenantSlugExtractor({ children }: { children: React.ReactNode }) {
  const { slug } = useParams<{ slug: string }>();
  const { setTenantSlug } = useBranding();

  React.useEffect(() => {
    if (slug) setTenantSlug(slug);
  }, [slug, setTenantSlug]);

  return <>{children}</>;
}

function App() {
  return (
    <BrandingProvider>
      <AuthProvider>
        <Router>
          <Routes>
            {/* Public routes */}
            <Route path="/:slug/login" element={<TenantSlugExtractor><LoginPage /></TenantSlugExtractor>} />

            {/* Protected routes */}
            <Route path="/:slug/*" element={
              <TenantSlugExtractor>
                <ProtectedRoute>
                  <Routes>
                    <Route path="/" element={<DashboardPage />} />
                    <Route path="/dashboard" element={<DashboardPage />} />
                    <Route path="/patients" element={<PatientsPage />} />
                    <Route path="/patients/:id" element={<PatientDetailPage />} />
                    <Route path="/appointments" element={<AppointmentsPage />} />
                    <Route path="/encounters" element={<EncountersPage />} />
                    <Route path="/encounters/:id" element={<EncounterDetailPage />} />
                    <Route path="/lab" element={<LaboratoryPage />} />
                    <Route path="/pharmacy" element={<PharmacyPage />} />
                    <Route path="/billing" element={<BillingPage />} />
                    <Route path="/prescriptions" element={<PrescriptionsPage />} />
                    <Route path="/ai" element={<AIAssistantPage />} />
                    <Route path="*" element={<Navigate to="/" replace />} />
                  </Routes>
                </ProtectedRoute>
              </TenantSlugExtractor>
            } />

            {/* Redirect root to a default tenant or show selector */}
            <Route path="/" element={<Navigate to="/demo/login" replace />} />
            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </Router>
        <Toaster />
      </AuthProvider>
    </BrandingProvider>
  );
}

export default App;
