import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { ThemeProvider } from '@/app/ThemeProvider'
import { AuthProvider } from '@/features/auth/AuthContext'
import * as authApi from '@/features/auth/authApi'
import * as settingsApi from './settingsApi'
import { SettingsPage } from './SettingsPage'
import type { AuthResponse } from '@/types/auth'

vi.mock('@/features/auth/authApi', () => ({
  fetchMe: vi.fn(),
  login: vi.fn(),
  logout: vi.fn(),
}))

vi.mock('./settingsApi', () => ({
  fetchSettings: vi.fn(),
  updateSettings: vi.fn(),
}))

const mockAuthData: AuthResponse = {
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

describe('SettingsPage', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    vi.mocked(authApi.fetchMe).mockResolvedValue(mockAuthData)
    vi.mocked(settingsApi.updateSettings).mockResolvedValue({
      message: 'Pengaturan berhasil disimpan.',
      settings: {
        ...mockAuthData.settings,
        theme: 'dark',
        timezone: 'Asia/Jakarta',
      },
    })
  })

  it('menyimpan perubahan tema dan zona waktu ke API', async () => {
    const user = userEvent.setup()

    render(
      <ThemeProvider>
        <AuthProvider>
          <SettingsPage />
        </AuthProvider>
      </ThemeProvider>
    )

    await user.click(screen.getByRole('button', { name: 'Gelap (Dark)' }))
    await user.selectOptions(screen.getByLabelText('Zona Waktu'), 'Asia/Jakarta')
    await user.click(screen.getByRole('button', { name: /Simpan Perubahan/i }))

    await waitFor(() => {
      expect(settingsApi.updateSettings).toHaveBeenCalledWith(
        expect.objectContaining({
          theme: 'dark',
          timezone: 'Asia/Jakarta',
        })
      )
    })
  })
})
