import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { render, screen, waitFor } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import * as notificationsApi from './notificationsApi'
import { NotificationsPage } from './NotificationsPage'

vi.mock('./notificationsApi', () => ({
  fetchNotifications: vi.fn(),
  fetchUnreadCount: vi.fn(),
  markNotificationRead: vi.fn(),
  markAllNotificationsRead: vi.fn(),
  deleteNotification: vi.fn(),
}))

describe('NotificationsPage', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    vi.mocked(notificationsApi.fetchNotifications).mockResolvedValue({
      unread_count: 1,
      notifications: [
        {
          id: 1,
          user_id: 1,
          type: 'reminder',
          title: 'Pengingat Tugas: Finalisasi API',
          message: 'Waktunya menindaklanjuti tugas Finalisasi API.',
          related_type: 'task',
          related_id: 42,
          read_at: null,
          created_at: '2026-12-09T06:00:00Z',
          updated_at: '2026-12-09T06:00:00Z',
        },
      ],
    })
  })

  it('menampilkan daftar notifikasi, badge unread, dan tombol tandai semua dibaca', async () => {
    const qc = new QueryClient({ defaultOptions: { queries: { retry: false } } })

    render(
      <MemoryRouter>
        <QueryClientProvider client={qc}>
          <NotificationsPage />
        </QueryClientProvider>
      </MemoryRouter>
    )

    await waitFor(() => {
      expect(screen.getByText('Pengingat Tugas: Finalisasi API')).toBeInTheDocument()
    })
    expect(screen.getByRole('button', { name: /Tandai Semua Dibaca \(1\)/i })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: /Buka/i })).toBeInTheDocument()
  })
})
