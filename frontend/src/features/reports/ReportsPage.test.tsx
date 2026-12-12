import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { render, screen, waitFor } from '@testing-library/react'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import * as categoriesApi from '@/features/categories/categoriesApi'
import * as projectsApi from '@/features/projects/projectsApi'
import * as reportsApi from './reportsApi'
import { ReportsPage } from './ReportsPage'

vi.mock('./reportsApi', async () => {
  const actual = await vi.importActual<typeof import('./reportsApi')>('./reportsApi')
  return {
    ...actual,
    fetchReportOverview: vi.fn(),
  }
})

vi.mock('@/features/categories/categoriesApi', () => ({
  fetchCategories: vi.fn(),
}))

vi.mock('@/features/projects/projectsApi', () => ({
  fetchProjects: vi.fn(),
}))

describe('ReportsPage', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    vi.mocked(categoriesApi.fetchCategories).mockResolvedValue([])
    vi.mocked(projectsApi.fetchProjects).mockResolvedValue([])
    vi.mocked(reportsApi.fetchReportOverview).mockResolvedValue({
      filters: {
        period: 'weekly',
        date_from: '2026-11-10',
        date_to: '2026-12-09',
        category_id: null,
        project_id: null,
        status: 'all',
        priority: 'all',
        timezone: 'Asia/Makassar',
      },
      summary: {
        total_tasks: 10,
        completed_tasks: 8,
        in_progress_tasks: 2,
        overdue_tasks: 1,
        completion_rate: 80,
        active_projects: 2,
        total_goals: 2,
        completed_goals: 1,
        avg_goal_progress: 75,
      },
      productivity_series: [{ label: 'W49', created: 10, completed: 8 }],
      category_distribution: [{ category_id: 1, name: 'Work', color: '#6D28D9', total: 10, completed: 8 }],
      project_progress: [],
      goal_achievement: [],
      overdue_tasks: [],
    })
  })

  it('menampilkan metrik produktivitas dan tombol export PDF & Excel', async () => {
    const qc = new QueryClient({ defaultOptions: { queries: { retry: false } } })

    render(
      <QueryClientProvider client={qc}>
        <ReportsPage />
      </QueryClientProvider>
    )

    await waitFor(() => {
      expect(screen.getByText('80%')).toBeInTheDocument()
    })
    expect(screen.getByText('Export PDF')).toBeInTheDocument()
    expect(screen.getByText('Export Excel')).toBeInTheDocument()
  })
})
