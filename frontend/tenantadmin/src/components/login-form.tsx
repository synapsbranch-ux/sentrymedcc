import { useNavigate } from "react-router-dom"
import { useState } from "react"
import { cn } from "@/lib/utils"
import { Button } from "@/components/ui/button"
import api from "@/lib/api"
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
// Alert component removed - using inline div for error display

import { useTenant } from "@/contexts/tenant-context"
import { useAuth } from "@/contexts/auth-context"

export function LoginForm({
  className,
  ...props
}: React.ComponentPropsWithoutRef<"div">) {
  const navigate = useNavigate()
  const { branding, slug, isLoading: isTenantLoading } = useTenant()
  const { login } = useAuth()

  const [email, setEmail] = useState("")
  const [password, setPassword] = useState("")
  const [isLoggingIn, setIsLoggingIn] = useState(false)
  const [loginError, setLoginError] = useState<string | null>(null)

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setLoginError(null)
    setIsLoggingIn(true)

    try {
      // Use AuthContext login to ensure global state is updated
      await login(email, password);

      console.log("Login successful, redirecting to dashboard");
      navigate(`/${slug}/admin/dashboard`);

    } catch (err: any) {
      console.error("Login error:", err);
      if (err.response && err.response.data && err.response.data.detail) {
        setLoginError(err.response.data.detail);
      } else {
        setLoginError("An unexpected error occurred. Please try again.");
      }
    } finally {
      setIsLoggingIn(false)
    }
  }

  // Format slug for display (e.g., north-hospital -> North Hospital)
  const tenantName = slug ? slug.split('-').map(w => w.charAt(0).toUpperCase() + w.slice(1)).join(' ') : "Hospital"
  const isLoading = isTenantLoading || isLoggingIn

  return (
    <div className={cn("flex flex-col gap-6", className)} {...props}>
      <Card>
        <CardHeader className="text-center flex flex-col items-center">
          {branding?.logo_url ? (
            <img
              src={branding.logo_url}
              alt="Logo"
              className="h-16 w-auto mb-4 object-contain"
            />
          ) : (
            <div className="h-12 w-12 bg-primary/10 rounded-full mb-4 flex items-center justify-center">
              <span className="text-xl font-bold text-primary">{tenantName.charAt(0)}</span>
            </div>
          )}
          <CardTitle className="text-xl">{tenantName} Admin Portal</CardTitle>
          <CardDescription>
            Secure Access for Tenant Administrators
          </CardDescription>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleSubmit}>
            <div className="grid gap-6">
              {loginError && (
                <div className="text-sm font-medium text-destructive text-center p-2 bg-destructive/10 rounded-md">
                  {loginError}
                </div>
              )}
              <div className="grid gap-6">
                <div className="grid gap-2">
                  <Label htmlFor="email">Email</Label>
                  <Input
                    id="email"
                    type="email"
                    placeholder="admin@hospital.com"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                  />
                </div>
                <div className="grid gap-2">
                  <div className="flex items-center">
                    <Label htmlFor="password">Password</Label>
                  </div>
                  <Input
                    id="password"
                    type="password"
                    required
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                  />
                </div>
                <Button
                  type="submit"
                  className="w-full"
                  disabled={isLoading}
                  style={branding?.primary_color ? { backgroundColor: branding.primary_color } : {}}
                >
                  {isLoading ? "Signing in..." : "Sign in"}
                </Button>
              </div>
            </div>
          </form>
        </CardContent>
      </Card>
      <div className="text-balance text-center text-xs text-muted-foreground [&_a]:underline [&_a]:underline-offset-4 [&_a]:hover:text-primary  ">
        By clicking sign in, you agree to our <a href="#">Terms of Service</a>{" "}
        and <a href="#">Privacy Policy</a>.
      </div>
    </div>
  )
}
