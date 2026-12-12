import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { AuthProvider } from '@/features/auth/AuthContext'
import * as authApi from '@/features/auth/authApi'
import type { AuthResponse } from '@/types/auth'
import { THEME_STORAGE_KEY, ThemeProvider, useTheme } from './ThemeProvider'

vi.mock('@/features/auth/authApi', () => ({
  fetchMe: vi.fn(),
  login: vi.fn(),
  logout: vi.fn(),
}))

const mockAuthLight: AuthResponse = {
  user: {
    id: 1,
    name: 'Pemilik Tuntasin',
    email: 'owner@tuntasin.local',
    avatar_path: null,
    created_at: '2026-12-09T00:00:00Z',
    updated_at: '2026-12-09T00:00:00Z',
  },
  settings: {
    id: 1,
    user_id: 1,
    language: 'id',
    timezone: 'Asia/Makassar',
    date_format: 'DD/MM/YYYY',
    time_format: '24h',
    theme: 'light',
    notification_preferences: {
      in_app: true,
      upcoming_deadline: true,
      overdue_task: true,
      project_milestone: true,
    },
    reminder_defaults: {
      lead_minutes: 30,
      default_channel: 'in_app',
    },
  },
}

function ThemeHarness() {
  const { theme, setTheme, toggleTheme } = useTheme()
  return (
    <div>
      <span data-testid="active-theme">{theme}</span>
      <button type="button" onClick={() => setTheme('light')}>
        Set Light
      </button>
      <button type="button" onClick={() => setTheme('dark')}>
        Set Dark
      </button>
      <button type="button" onClick={toggleTheme}>
        Toggle Theme
      </button>
    </div>
  )
}

describe('ThemeProvider & AuthProvider stability', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    localStorage.clear()
    document.documentElement.classList.remove('dark')
    vi.mocked(authApi.fetchMe).mockResolvedValue(mockAuthLight)
  })

  it('tidak memicu fetchMe ulang dan tidak membalikkan tema saat user toggle ke Dark Mode', async () => {
    const user = userEvent.setup()

    render(
      <ThemeProvider>
        <AuthProvider>
          <ThemeHarness />
        </AuthProvider>
      </ThemeProvider>
    )

    await waitFor(() => {
      expect(authApi.fetchMe).toHaveBeenCalledTimes(1)
    })

    expect(screen.getByTestId('active-theme')).toHaveTextContent('light')
    expect(document.documentElement.classList.contains('dark')).toBe(false)

    await user.click(screen.getByRole('button', { name: 'Toggle Theme' }))

    expect(screen.getByTestId('active-theme')).toHaveTextContent('dark')
    expect(document.documentElement.classList.contains('dark')).toBe(true)
    expect(localStorage.getItem(THEME_STORAGE_KEY)).toBe('dark')

    // Pastikan fetchMe tidak terpanggil ulang sehingga tema tidak dibalikkan ke light
    expect(authApi.fetchMe).toHaveBeenCalledTimes(1)
  })

  it('mempertahankan preferensi Dark Mode di localStorage setelah refresh meski server mengembalikan light', async () => {
    localStorage.setItem(THEME_STORAGE_KEY, 'dark')

    render(
      <ThemeProvider>
        <AuthProvider>
          <ThemeHarness />
        </AuthProvider>
      </ThemeProvider>
    )

    await waitFor(() => {
      expect(authApi.fetchMe).toHaveBeenCalledTimes(1)
    })

    expect(screen.getByTestId('active-theme')).toHaveTextContent('dark')
    expect(document.documentElement.classList.contains('dark')).toBe(true)
    expect(localStorage.getItem(THEME_STORAGE_KEY)).toBe('dark')
  })

  it('mempertahankan Light Mode secara eksplisit dan tidak berubah sendiri', async () => {
    const user = userEvent.setup()
    localStorage.setItem(THEME_STORAGE_KEY, 'dark')

    render(
      <ThemeProvider>
        <AuthProvider>
          <ThemeHarness />
        </AuthProvider>
      </ThemeProvider>
    )

    await user.click(screen.getByRole('button', { name: 'Set Light' }))

    expect(screen.getByTestId('active-theme')).toHaveTextContent('light')
    expect(document.documentElement.classList.contains('dark')).toBe(false)
    expect(localStorage.getItem(THEME_STORAGE_KEY)).toBe('light')
  })
})
