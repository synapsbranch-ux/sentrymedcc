import React, { createContext, useContext, useState, useEffect, useCallback } from 'react'
import api from '@/lib/api'

interface User {
    id: string
    email: string
    role: string
}

interface AuthContextType {
    user: User | null
    isAuthenticated: boolean
    isLoading: boolean
    challengeRequired: boolean
    challengeSession: string | null
    login: (email: string, password: string) => Promise<void>
    logout: () => Promise<void>
    completeChallenge: (password: string) => Promise<void>
    error: string | null
}

const AuthContext = createContext<AuthContextType | undefined>(undefined)

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
    const [user, setUser] = useState<User | null>(null)
    const [isLoading, setIsLoading] = useState(true)
    const [challengeRequired, setChallengeRequired] = useState(false)
    const [challengeSession, setChallengeSession] = useState<string | null>(null)
    const [loginEmail, setLoginEmail] = useState<string | null>(null)
    const [error, setError] = useState<string | null>(null)

    const fetchUser = useCallback(async () => {
        try {
            const { data: userData } = await api.get('/auth/me')

            // Validate SUPER_ADMIN access by trying to fetch tenants
            // This is the source of truth as specified in the analysis
            try {
                await api.get('/tenants/')
                setUser({ ...userData, role: 'SUPER_ADMIN' })
            } catch (e: any) {
                if (e.response?.status === 403) {
                    setError('Access Denied: Super Admin account required.')
                    logout()
                } else {
                    throw e
                }
            }
        } catch (err) {
            setUser(null)
        } finally {
            setIsLoading(false)
        }
    }, [])

    useEffect(() => {
        const token = localStorage.getItem('access_token')
        if (token) {
            fetchUser()
        } else {
            setIsLoading(false)
        }
    }, [fetchUser])

    const login = async (email: string, password: string) => {
        setError(null)
        setChallengeRequired(false)
        setLoginEmail(email)

        try {
            const response = await api.post('/auth/login', { email, password })
            handleAuthSuccess(response.data)
        } catch (err: any) {
            if (err.response?.status === 403) {
                const challenge = err.response.headers['x-challenge']
                const session = err.response.headers['x-session']
                if (challenge === 'NEW_PASSWORD_REQUIRED') {
                    setChallengeSession(session)
                    setChallengeRequired(true)
                    return
                }
            }
            setError(err.response?.data?.detail || 'Login failed')
            throw err
        }
    }

    const completeChallenge = async (newPassword: string) => {
        setError(null)
        if (!challengeSession || !loginEmail) return

        try {
            const response = await api.post('/auth/force-change-password', {
                session: challengeSession,
                username: loginEmail,
                new_password: newPassword
            })
            handleAuthSuccess(response.data)
        } catch (err: any) {
            setError(err.response?.data?.detail || 'Failed to update password')
            throw err
        }
    }

    const handleAuthSuccess = (data: any) => {
        localStorage.setItem('access_token', data.access_token)
        localStorage.setItem('refresh_token', data.refresh_token)
        localStorage.setItem('id_token', data.id_token)
        setChallengeRequired(false)
        setChallengeSession(null)
        fetchUser()
    }

    const logout = async () => {
        try {
            await api.post('/auth/logout')
        } catch (e) {
            // Ignore logout errors
        } finally {
            localStorage.clear()
            setUser(null)
            window.location.href = '/login'
        }
    }

    return (
        <AuthContext.Provider value={{
            user,
            isAuthenticated: !!user,
            isLoading,
            challengeRequired,
            challengeSession,
            login,
            logout,
            completeChallenge,
            error
        }}>
            {children}
        </AuthContext.Provider>
    )
}

export const useAuth = () => {
    const context = useContext(AuthContext)
    if (context === undefined) {
        throw new Error('useAuth must be used within an AuthProvider')
    }
    return context
}
