import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom"
import LoginPage from "@/pages/LoginPage"
import DashboardPage from "@/pages/DashboardPage"
import StaffPage from "@/pages/StaffPage"
import SettingsPage from "@/pages/SettingsPage"
import { Toaster } from "@/components/ui/sonner"
import { TenantProvider } from "@/contexts/tenant-context"
import { AuthProvider } from "@/contexts/auth-context"
import { ProtectedRoute } from "@/components/protected-route"

export default function App() {
  return (
    <BrowserRouter>
      <TenantProvider>
        <AuthProvider>
          <Routes>
            {/* Redirect root to a demo tenant for smooth DX */}
            <Route path="/" element={<Navigate to="/demo-hospital/login" replace />} />

            {/* Dynamic Tenant Routes */}
            <Route path="/:slug/login" element={<LoginPage />} />

            <Route path="/:slug/admin" element={<ProtectedRoute />}>
              <Route path="dashboard" element={<DashboardPage />} />
              <Route path="staff" element={<StaffPage />} />
              <Route path="settings" element={<SettingsPage />} />
            </Route>

            {/* Fallback */}
            <Route path="*" element={<div>404 - Page Not Found</div>} />
          </Routes>
        </AuthProvider>
        <Toaster />
      </TenantProvider>
    </BrowserRouter>
  )
}
