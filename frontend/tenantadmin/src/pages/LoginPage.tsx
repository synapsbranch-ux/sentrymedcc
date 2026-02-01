import { LoginForm } from "@/components/login-form"
import { useTenant } from "@/contexts/tenant-context"

export default function LoginPage() {
    const { branding, isLoading: _isLoading, error } = useTenant()

    if (error) {
        return (
            <div className="flex min-h-svh w-full items-center justify-center p-6 md:p-10">
                <div className="max-w-md text-center">
                    <h1 className="text-2xl font-bold text-destructive">Tenant Not Found</h1>
                    <p className="mt-2 text-muted-foreground">{error}</p>
                    <p className="mt-4 text-sm">Please check the URL and try again.</p>
                </div>
            </div>
        )
    }

    const bgStyle = branding?.login_bg_url
        ? { backgroundImage: `url(${branding.login_bg_url})`, backgroundSize: 'cover', backgroundPosition: 'center' }
        : {}

    return (
        <div className="flex min-h-svh w-full items-center justify-center p-6 md:p-10" style={bgStyle}>
            {/* Overlay if using bg image */}
            {branding?.login_bg_url && <div className="absolute inset-0 bg-black/40 z-0" />}

            <div className="w-full max-w-sm z-10">
                <LoginForm />
            </div>
        </div>
    )
}
