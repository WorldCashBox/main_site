'use client'

import { createContext, useContext, useState, useEffect, ReactNode } from 'react'
import { useRouter } from 'next/navigation'

interface AuthContextType {
  isAuthenticated: boolean
  isLoading: boolean
  login: (username: string, password: string) => Promise<boolean>
  logout: () => void
  officeLoginUrl: string
}

const AuthContext = createContext<AuthContextType | undefined>(undefined)

const OFFICE_URL = process.env.NEXT_PUBLIC_OFFICE_URL || 'https://office.worldcashbox.ru'

function buildOfficeLoginHref() {
  const next = typeof window !== 'undefined' ? `${window.location.origin}/admin` : 'https://worldcashbox.ru/admin'
  return `${OFFICE_URL.replace(/\/$/, '')}/login?next=${encodeURIComponent(next)}`
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [isAuthenticated, setIsAuthenticated] = useState(false)
  const [isLoading, setIsLoading] = useState(true)
  const [officeLoginUrl, setOfficeLoginUrl] = useState(`${OFFICE_URL}/login`)
  const router = useRouter()

  useEffect(() => {
    setOfficeLoginUrl(buildOfficeLoginHref())
    const checkAuth = async () => {
      try {
        const response = await fetch('/api/admin/auth/check', { credentials: 'include' })
        if (response.ok) {
          setIsAuthenticated(true)
        } else {
          setIsAuthenticated(false)
        }
      } catch {
        setIsAuthenticated(false)
      } finally {
        setIsLoading(false)
      }
    }
    checkAuth()
  }, [])

  const login = async (username: string, password: string): Promise<boolean> => {
    try {
      const response = await fetch('/api/admin/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify({ username, password }),
      })

      if (response.ok) {
        setIsAuthenticated(true)
        return true
      }
      return false
    } catch {
      return false
    }
  }

  const logout = async () => {
    try {
      await fetch('/api/admin/auth/logout', { method: 'POST', credentials: 'include' })
    } catch (error) {
      console.error('Logout error:', error)
    } finally {
      setIsAuthenticated(false)
      router.push('/admin/login')
    }
  }

  return (
    <AuthContext.Provider value={{ isAuthenticated, isLoading, login, logout, officeLoginUrl }}>
      {children}
    </AuthContext.Provider>
  )
}

export function useAuth() {
  const context = useContext(AuthContext)
  if (context === undefined) {
    throw new Error('useAuth must be used within an AuthProvider')
  }
  return context
}
