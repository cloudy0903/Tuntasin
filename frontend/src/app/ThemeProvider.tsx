import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react'

export type ThemeMode = 'light' | 'dark'

interface ThemeContextValue {
  theme: ThemeMode
  resolvedTheme: ThemeMode
  setTheme: (theme: ThemeMode | 'system') => void
  toggleTheme: () => ThemeMode
}

const ThemeContext = createContext<ThemeContextValue | null>(null)
export const THEME_STORAGE_KEY = 'tuntasin-theme'

export function normalizeTheme(value: string | null | undefined): ThemeMode {
  return value === 'dark' ? 'dark' : 'light'
}

export function readStoredTheme(): ThemeMode | null {
  try {
    const saved = localStorage.getItem(THEME_STORAGE_KEY)
    if (saved === 'light' || saved === 'dark') {
      return saved
    }
    return null
  } catch {
    return null
  }
}

function applyThemeToDocument(mode: ThemeMode) {
  const root = document.documentElement
  root.classList.toggle('dark', mode === 'dark')
  root.style.colorScheme = mode
}

function persistTheme(mode: ThemeMode) {
  try {
    localStorage.setItem(THEME_STORAGE_KEY, mode)
  } catch {
    // Abaikan jika storage tidak tersedia (mis. mode privat ketat)
  }
}

export function ThemeProvider({ children }: { children: ReactNode }) {
  const [theme, setThemeState] = useState<ThemeMode>(() => readStoredTheme() ?? 'light')

  useEffect(() => {
    applyThemeToDocument(theme)
    persistTheme(theme)
  }, [theme])

  const setTheme = useCallback((nextTheme: ThemeMode | 'system') => {
    const normalized = normalizeTheme(nextTheme)
    applyThemeToDocument(normalized)
    persistTheme(normalized)
    setThemeState(normalized)
  }, [])

  const toggleTheme = useCallback((): ThemeMode => {
    let nextValue: ThemeMode = 'light'
    setThemeState((prev) => {
      nextValue = prev === 'dark' ? 'light' : 'dark'
      applyThemeToDocument(nextValue)
      persistTheme(nextValue)
      return nextValue
    })
    return nextValue
  }, [])

  const value = useMemo<ThemeContextValue>(
    () => ({
      theme,
      resolvedTheme: theme,
      setTheme,
      toggleTheme,
    }),
    [theme, setTheme, toggleTheme]
  )

  return <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>
}

export function useTheme() {
  const ctx = useContext(ThemeContext)
  if (!ctx) {
    throw new Error('useTheme must be used within ThemeProvider')
  }
  return ctx
}
