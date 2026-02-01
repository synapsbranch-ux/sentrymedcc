import { createContext, useContext, useEffect, useState } from "react"
import type { ReactNode } from "react"
import { useNavigate } from "react-router-dom"
import api from "@/lib/api"
import { toast } from "sonner"

interface User {
    id: string
    email: string
    full_name: string
    role: string
    is_active: boolean
}

interface AuthContextType {
    user: User | null
    isAuthenticated: boolean
    isLoading: boolean
    login: (email: string, password: string) => Promise<void>
    logout: () => void
}

const AuthContext = createContext<AuthContextType | undefined>(undefined)

export function AuthProvider({ children }: { children: ReactNode }) {
    const [user, setUser] = useState<User | null>(null)
    const [isLoading, setIsLoading] = useState(true)
    const navigate = useNavigate()

    useEffect(() => {
        // Hydrate from localStorage / validate token
        const token = localStorage.getItem("token")
        if (token) {
            // Optimistically set authenticated if token exists, 
            // or fetch /users/me to validate. For now, simple check.
            // Ideally call api.get('/auth/me')
            api.get<User>('/auth/me')
                .then(res => setUser(res.data))
                .catch(() => {
                    localStorage.removeItem("token")
                    setUser(null)
                })
                .finally(() => setIsLoading(false))
        } else {
            setIsLoading(false)
        }
    }, [])

    const login = async (email: string, password: string) => {
        try {
            const response = await api.post('/auth/login', { email, password })
            const { access_token, id_token, refresh_token } = response.data

            // Use id_token (contains email claim) for API calls, fallback to access_token
            localStorage.setItem("token", id_token || access_token)
            if (refresh_token) localStorage.setItem("refresh_token", refresh_token)

            // Backend login returns tokens only, NOT user data
            // Fetch user profile after storing token
            const userResponse = await api.get<User>('/auth/me')
            setUser(userResponse.data)

            toast.success("Welcome back!")
        } catch (error: any) {
            toast.error(error.response?.data?.detail || "Login failed")
            throw error
        }
    }

    const logout = () => {
        // Fire and forget backend logout
        api.post('/auth/logout').catch(console.error)

        localStorage.removeItem("token")
        setUser(null)
        // Redirect to login handled by ProtectedRoute or caller
        const slug = window.location.pathname.split('/')[1]
        if (slug && slug !== 'login') {
            navigate(`/${slug}/login`)
        } else {
            navigate('/login')
        }
    }

    return (
        <AuthContext.Provider value={{ user, isAuthenticated: !!user, isLoading, login, logout }}>
            {children}
        </AuthContext.Provider>
    )
}

export function useAuth() {
    const context = useContext(AuthContext)
    if (context === undefined) {
        throw new Error("useAuth must be used within an AuthProvider")
    }
    return context
}
