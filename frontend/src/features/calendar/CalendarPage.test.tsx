import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter } from 'react-router-dom'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import * as categoriesApi from '@/features/categories/categoriesApi'
import * as projectsApi from '@/features/projects/projectsApi'
import * as calendarApi from './calendarApi'
import { CalendarPage } from './CalendarPage'
import {
  formatMonthYear,
  getDaysInMonth,
  getMonthCalendarDays,
  getTodayDateKey,
  groupEventsByDate,
} from './calendarUtils'

vi.mock('./calendarApi', () => ({
  fetchCalendarEvents: vi.fn(),
}))

vi.mock('@/features/categories/categoriesApi', () => ({
  fetchCategories: vi.fn(),
}))

vi.mock('@/features/projects/projectsApi', () => ({
  fetchProjects: vi.fn(),
}))

describe('calendarUtils', () => {
  it('menghitung jumlah hari secara akurat termasuk tahun kabisat', () => {
    expect(getDaysInMonth(2024, 1)).toBe(29) // Februari 2024 (kabisat)
    expect(getDaysInMonth(2026, 1)).toBe(28) // Februari 2026 (bukan kabisat)
    expect(getDaysInMonth(2028, 1)).toBe(29) // Februari 2028 (kabisat)
    expect(getDaysInMonth(2026, 11)).toBe(31) // Desember 2026
  })

  it('menyusun 42 sel grid kalender mulai dari Minggu hingga Sabtu', () => {
    const reference = new Date(2026, 11, 12) // 12 Desember 2026
    const cells = getMonthCalendarDays(2026, 11, reference)

    expect(cells).toHaveLength(42)
    // 1 Desember 2026 adalah hari Selasa (getDay() === 2), jadi ada 2 hari dari November (29 & 30)
    expect(cells[0].dateKey).toBe('2026-11-29')
    expect(cells[0].isPrevMonth).toBe(true)
    expect(cells[2].dateKey).toBe('2026-12-01')
    expect(cells[2].isCurrentMonth).toBe(true)

    const todayCell = cells.find((c) => c.isToday)
    expect(todayCell?.dateKey).toBe('2026-12-12')
  })

  it('mengelompokkan event berdasarkan tanggal tanpa kehilangan data', () => {
    const grouped = groupEventsByDate([
      {
        id: 'task-1',
        entity_type: 'task',
        entity_id: 1,
        title: 'Review Sprint',
        start: '2026-12-15T09:00:00+08:00',
        end: '2026-12-15T10:00:00+08:00',
        allDay: false,
        color: '#6D28D9',
        extendedProps: { status: 'in_progress' },
      },
    ])

    expect(grouped['2026-12-15']).toHaveLength(1)
    expect(grouped['2026-12-15'][0].title).toBe('Review Sprint')
  })
})

describe('CalendarPage', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    vi.mocked(categoriesApi.fetchCategories).mockResolvedValue([])
    vi.mocked(projectsApi.fetchProjects).mockResolvedValue([])
    const todayKey = getTodayDateKey()
    vi.mocked(calendarApi.fetchCalendarEvents).mockResolvedValue({
      timezone: 'Asia/Makassar',
      events: [
        {
          id: 'task-101',
          entity_type: 'task',
          entity_id: 101,
          title: 'Presentasi Laporan Bulanan',
          start: `${todayKey}T10:00:00+08:00`,
          end: `${todayKey}T11:00:00+08:00`,
          allDay: false,
          color: '#6D28D9',
          extendedProps: {
            status: 'todo',
            priority: 'high',
            is_overdue: false,
            category_name: 'Kantor',
          },
        },
      ],
    })
  })

  function renderPage() {
    const queryClient = new QueryClient({
      defaultOptions: { queries: { retry: false } },
    })

    return render(
      <QueryClientProvider client={queryClient}>
        <MemoryRouter initialEntries={['/calendar']}>
          <CalendarPage />
        </MemoryRouter>
      </QueryClientProvider>
    )
  }

  it('menampilkan kalender bulanan, navigasi bulan, tombol Hari Ini, dan agenda tanggal', async () => {
    const user = userEvent.setup()
    const now = new Date()
    const currentMonthLabel = formatMonthYear(now.getFullYear(), now.getMonth())
    const nextDate = new Date(now.getFullYear(), now.getMonth() + 1, 1)
    const nextMonthLabel = formatMonthYear(nextDate.getFullYear(), nextDate.getMonth())

    renderPage()

    // Header bulan & tahun aktif + susunan hari Minggu..Sabtu
    expect(screen.getByText(currentMonthLabel)).toBeInTheDocument()
    expect(screen.getByText('Minggu')).toBeInTheDocument()
    expect(screen.getByText('Sabtu')).toBeInTheDocument()

    // Agenda pada hari ini tampil di panel detail
    await waitFor(() => {
      expect(screen.getAllByText('Presentasi Laporan Bulanan').length).toBeGreaterThanOrEqual(1)
    })

    // Navigasi ke bulan berikutnya
    await user.click(screen.getByRole('button', { name: 'Bulan berikutnya' }))
    expect(screen.getByText(nextMonthLabel)).toBeInTheDocument()

    // Kembali ke bulan saat ini via tombol Hari Ini
    await user.click(screen.getByRole('button', { name: 'Hari Ini' }))
    expect(screen.getByText(currentMonthLabel)).toBeInTheDocument()
  })
})
