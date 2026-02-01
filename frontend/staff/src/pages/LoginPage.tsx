import { useState, useEffect } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { useAuth } from '@/contexts/AuthContext';
import { useBranding } from '@/contexts/BrandingContext';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from '@/components/ui/card';
import { Stethoscope, AlertCircle } from 'lucide-react';
import { toast } from 'sonner';

export default function LoginPage() {
    const { slug } = useParams<{ slug: string }>();
    const navigate = useNavigate();
    const { login, isAuthenticated, isLoading: authLoading } = useAuth();
    const { branding, isLoading: brandingLoading } = useBranding();

    const [email, setEmail] = useState('');
    const [password, setPassword] = useState('');
    const [isSubmitting, setIsSubmitting] = useState(false);
    const [error, setError] = useState<string | null>(null);

    // Redirect if already authenticated (PREVENT LOOP)
    useEffect(() => {
        if (!authLoading && isAuthenticated) {
            navigate(`/${slug}/dashboard`, { replace: true });
        }
    }, [authLoading, isAuthenticated, navigate, slug]);

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        setError(null);
        setIsSubmitting(true);

        try {
            const result = await login(email, password);
            if (result.success) {
                toast.success('Connexion réussie');
                navigate(`/${slug}/dashboard`, { replace: true });
            } else if (result.requiresPasswordChange) {
                toast.warning('Changement de mot de passe requis');
                // Handle password change navigation if needed
            }
        } catch (err: unknown) {
            const axiosError = err as { response?: { data?: { detail?: string } } };
            const message = axiosError.response?.data?.detail || 'Identifiants incorrects';
            setError(message);
            toast.error(message);
        } finally {
            setIsSubmitting(false);
        }
    };

    if (brandingLoading || (authLoading && !isAuthenticated)) {
        return <div className="flex h-screen items-center justify-center font-medium">Chargement SentryMed...</div>;
    }

    return (
        <div className="min-h-screen flex items-center justify-center bg-slate-50">
            {/* Left side - Branding image */}
            <div className="hidden lg:flex lg:w-1/2 h-screen bg-primary/10 items-center justify-center overflow-hidden">
                {branding?.login_bg_url ? (
                    <img src={branding.login_bg_url} alt="Hospital" className="object-cover h-full w-full" />
                ) : (
                    <div className="flex flex-col items-center gap-4 opacity-20">
                        <Stethoscope className="w-48 h-48 text-primary" />
                        <div className="text-6xl font-black text-primary uppercase tracking-tighter">SentryMed</div>
                    </div>
                )}
            </div>

            {/* Right side - Login form */}
            <div className="w-full lg:w-1/2 flex items-center justify-center p-8">
                <Card className="w-full max-w-md shadow-xl border-none">
                    <CardHeader className="text-center pb-8 border-b mb-6">
                        {branding?.logo_url ? (
                            <img src={branding.logo_url} alt="Logo" className="h-16 mx-auto mb-4 object-contain" />
                        ) : (
                            <div className="flex justify-center mb-4">
                                <div className="bg-primary/10 p-4 rounded-3xl">
                                    <Stethoscope className="w-12 h-12 text-primary" />
                                </div>
                            </div>
                        )}
                        <CardTitle className="text-3xl font-bold tracking-tight">Portail Staff</CardTitle>
                        <CardDescription className="text-base">Connectez-vous à votre espace clinique</CardDescription>
                    </CardHeader>

                    <CardContent>
                        <form onSubmit={handleSubmit} className="space-y-5">
                            {error && (
                                <div className="flex items-center gap-3 text-destructive text-sm font-medium p-4 bg-destructive/5 border border-destructive/20 rounded-xl">
                                    <AlertCircle className="w-5 h-5 flex-shrink-0" />
                                    {error}
                                </div>
                            )}

                            <div className="space-y-2">
                                <Label htmlFor="email" className="text-sm font-semibold">Email Professionnel</Label>
                                <Input
                                    id="email"
                                    type="email"
                                    placeholder="nom@hopital.com"
                                    className="h-12 border-slate-200 focus:border-primary focus:ring-primary/20"
                                    value={email}
                                    onChange={(e) => setEmail(e.target.value)}
                                    required
                                    disabled={isSubmitting}
                                />
                            </div>

                            <div className="space-y-2">
                                <div className="flex justify-between items-center">
                                    <Label htmlFor="password" title="password" className="text-sm font-semibold">Mot de passe</Label>
                                    <button type="button" className="text-xs text-primary font-medium hover:underline">Oublié ?</button>
                                </div>
                                <Input
                                    id="password"
                                    type="password"
                                    value={password}
                                    className="h-12 border-slate-200 focus:border-primary focus:ring-primary/20"
                                    onChange={(e) => setPassword(e.target.value)}
                                    required
                                    disabled={isSubmitting}
                                />
                            </div>

                            <Button type="submit" className="w-full h-12 text-lg font-bold shadow-lg shadow-primary/20 transition-all hover:translate-y-[-1px] active:translate-y-[0px]" disabled={isSubmitting}>
                                {isSubmitting ? 'Authentification...' : 'Se connecter'}
                            </Button>
                        </form>
                    </CardContent>

                    <CardFooter className="flex flex-col gap-2 pt-6 border-t text-center">
                        <p className="text-xs text-muted-foreground font-medium uppercase tracking-widest">
                            Sécurité Certifiée SentryMed
                        </p>
                    </CardFooter>
                </Card>
            </div>
        </div>
    );
}
