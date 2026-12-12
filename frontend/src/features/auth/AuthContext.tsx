import { createContext, useCallback, useContext, useEffect, useRef, useState, type ReactNode } from 'react'
import { readStoredTheme, useTheme } from '@/app/ThemeProvider'
import { fetchMe, login as loginApi, logout as logoutApi, type LoginPayload } from './authApi'
import type { UserProfile, UserSettings } from '@/types/auth'

interface AuthContextValue {
  user: UserProfile | null
  settings: UserSettings | null
  isLoading: boolean
  isAuthenticated: boolean
  login: (payload: LoginPayload) => Promise<void>
  logout: () => Promise<void>
  refreshAuth: () => Promise<void>
  setUser: (user: UserProfile) => void
  setSettings: (settings: UserSettings) => void
}

const AuthContext = createContext<AuthContextValue | null>(null)

export function AuthProvider({ children }: { children: ReactNode }) {
  const { setTheme } = useTheme()
  const [user, setUser] = useState<UserProfile | null>(null)
  const [settings, setSettingsState] = useState<UserSettings | null>(null)
  const [isLoading, setIsLoading] = useState(true)
  const hasInitialized = useRef(false)

  const syncSettingsFromServer = useCallback(
    (nextSettings: UserSettings) => {
      setSettingsState(nextSettings)
      // Jangan timpa pilihan tema pengguna yang sudah tersimpan di localStorage.
      // Hanya gunakan tema dari server jika belum ada preferensi lokal.
      if (!readStoredTheme() && (nextSettings.theme === 'light' || nextSettings.theme === 'dark')) {
        setTheme(nextSettings.theme)
      }
    },
    [setTheme]
  )

  const applySettings = useCallback(
    (nextSettings: UserSettings) => {
      setSettingsState(nextSettings)
      if (nextSettings.theme === 'light' || nextSettings.theme === 'dark') {
        setTheme(nextSettings.theme)
      }
    },
    [setTheme]
  )

  const refreshAuth = useCallback(async () => {
    try {
      const data = await fetchMe()
      if (data?.user) {
        setUser(data.user)
        syncSettingsFromServer(data.settings)
      } else {
        setUser(null)
        setSettingsState(null)
      }
    } catch {
      setUser(null)
      setSettingsState(null)
    } finally {
      setIsLoading(false)
    }
  }, [syncSettingsFromServer])

  useEffect(() => {
    if (hasInitialized.current) return
    hasInitialized.current = true
    void refreshAuth()
  }, [refreshAuth])

  const login = useCallback(
    async (payload: LoginPayload) => {
      const data = await loginApi(payload)
      setUser(data.user)
      syncSettingsFromServer(data.settings)
    },
    [syncSettingsFromServer]
  )

  const logout = useCallback(async () => {
    await logoutApi()
    setUser(null)
    setSettingsState(null)
  }, [])

  return (
    <AuthContext.Provider
      value={{
        user,
        settings,
        isLoading,
        isAuthenticated: user !== null,
        login,
        logout,
        refreshAuth,
        setUser,
        setSettings: applySettings,
      }}
    >
      {children}
    </AuthContext.Provider>
  )
}

export function useAuth() {
  const ctx = useContext(AuthContext)
  if (!ctx) {
    throw new Error('useAuth must be used within AuthProvider')
  }
  return ctx
}
