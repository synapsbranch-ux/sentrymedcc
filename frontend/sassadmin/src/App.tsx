import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom"
import { LoginForm } from "@/components/login-form"
import Dashboard from "@/pages/Dashboard"
import Overview from "@/pages/Overview"
import Tenants from "@/pages/Tenants"
import { AuthProvider } from "@/contexts/auth-context"
import { ProtectedRoute } from "@/components/ProtectedRoute"
import { Toaster } from "sonner"

export default function App() {
  return (
    <AuthProvider>
      <BrowserRouter>
        <Routes>
          <Route path="/" element={<Navigate to="/login" replace />} />
          <Route path="/login" element={
            <div className="flex min-h-svh w-full items-center justify-center p-6 md:p-10">
              <div className="w-full max-w-sm">
                <LoginForm />
              </div>
            </div>
          } />
          <Route path="/dashboard" element={
            <ProtectedRoute>
              <Dashboard />
            </ProtectedRoute>
          }>
            <Route index element={<Overview />} />
            <Route path="tenants" element={<Tenants />} />
          </Route>
        </Routes>
      </BrowserRouter>
      <Toaster />
    </AuthProvider>
  )
}
