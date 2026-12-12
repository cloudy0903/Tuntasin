import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { render, screen, waitFor } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import * as projectsApi from '@/features/projects/projectsApi'
import * as goalsApi from './goalsApi'
import { GoalsPage } from './GoalsPage'

vi.mock('./goalsApi', () => ({
  fetchGoals: vi.fn(),
  createGoal: vi.fn(),
  updateGoal: vi.fn(),
  archiveGoal: vi.fn(),
  deleteGoal: vi.fn(),
  createGoalMilestone: vi.fn(),
  updateGoalMilestone: vi.fn(),
  deleteGoalMilestone: vi.fn(),
}))

vi.mock('@/features/projects/projectsApi', () => ({
  fetchProjects: vi.fn(),
}))

describe('GoalsPage', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    vi.mocked(projectsApi.fetchProjects).mockResolvedValue([])
    vi.mocked(goalsApi.fetchGoals).mockResolvedValue([
      {
        id: 1,
        user_id: 1,
        title: 'Selesaikan Tuntasin MVP',
        description: 'Rilis semua modul utama dengan test lulus.',
        goal_type: 'short_term',
        start_date: '2026-12-01',
        target_date: '2026-12-31',
        status: 'in_progress',
        progress: 50,
        notes: null,
        completed_at: null,
        archived_at: null,
        milestones: [
          {
            id: 1,
            goal_id: 1,
            title: 'Phase 2 Core Modules',
            target_date: '2026-12-10',
            is_completed: true,
            completed_at: '2026-12-09T00:00:00Z',
            sort_order: 1,
          },
          {
            id: 2,
            goal_id: 1,
            title: 'Phase 3 Productivity',
            target_date: '2026-12-15',
            is_completed: false,
            completed_at: null,
            sort_order: 2,
          },
        ],
        projects: [{ id: 1, name: 'Tuntasin App', color: '#6D28D9', status: 'active', progress: 60 }],
        created_at: '2026-12-01T00:00:00Z',
        updated_at: '2026-12-09T00:00:00Z',
      },
    ])
  })

  it('menampilkan target, progres, milestone, dan proyek tertaut', async () => {
    const qc = new QueryClient({ defaultOptions: { queries: { retry: false } } })

    render(
      <MemoryRouter>
        <QueryClientProvider client={qc}>
          <GoalsPage />
        </QueryClientProvider>
      </MemoryRouter>
    )

    await waitFor(() => {
      expect(screen.getByText('Selesaikan Tuntasin MVP')).toBeInTheDocument()
    })
    expect(screen.getByText('50%')).toBeInTheDocument()
    expect(screen.getByText('Phase 2 Core Modules')).toBeInTheDocument()
    expect(screen.getByText('Tuntasin App')).toBeInTheDocument()
  })
})
