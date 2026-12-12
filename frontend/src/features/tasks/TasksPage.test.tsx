import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { render, screen, waitFor } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import * as categoriesApi from '@/features/categories/categoriesApi'
import * as projectsApi from '@/features/projects/projectsApi'
import * as tasksApi from './tasksApi'
import { TasksPage } from './TasksPage'

vi.mock('./tasksApi', () => ({
  fetchTasks: vi.fn(),
  completeTask: vi.fn(),
  reopenTask: vi.fn(),
}))

vi.mock('@/features/categories/categoriesApi', () => ({
  fetchCategories: vi.fn(),
}))

vi.mock('@/features/projects/projectsApi', () => ({
  fetchProjects: vi.fn(),
}))

describe('TasksPage', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    vi.mocked(categoriesApi.fetchCategories).mockResolvedValue([])
    vi.mocked(projectsApi.fetchProjects).mockResolvedValue([])
    vi.mocked(tasksApi.fetchTasks).mockResolvedValue({
      data: [
        {
          id: 10,
          user_id: 1,
          category_id: null,
          project_id: null,
          title: 'Finalisasi Modul Tugas',
          description: null,
          priority: 'urgent',
          status: 'in_progress',
          start_date: null,
          due_date: '2026-12-01T10:00:00Z',
          estimated_duration: 60,
          actual_duration: null,
          notes: null,
          completed_at: null,
          archived_at: null,
          is_overdue: true,
          subtasks_count: 3,
          completed_subtasks_count: 1,
          created_at: '2026-12-01T00:00:00Z',
          updated_at: '2026-12-01T00:00:00Z',
        },
      ],
      current_page: 1,
      last_page: 1,
      per_page: 25,
      total: 1,
    })
  })

  it('menampilkan daftar tugas, badge overdue, dan rasio subtask', async () => {
    const qc = new QueryClient({ defaultOptions: { queries: { retry: false } } })

    render(
      <QueryClientProvider client={qc}>
        <MemoryRouter initialEntries={['/tasks']}>
          <TasksPage />
        </MemoryRouter>
      </QueryClientProvider>
    )

    await waitFor(() => {
      expect(screen.getByText('Finalisasi Modul Tugas')).toBeInTheDocument()
    })
    expect(screen.getByText('Overdue')).toBeInTheDocument()
    expect(screen.getByText('Subtask 1/3')).toBeInTheDocument()
  })
})
