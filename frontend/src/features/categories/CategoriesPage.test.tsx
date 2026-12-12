import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { render, screen, waitFor } from '@testing-library/react'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import * as categoriesApi from './categoriesApi'
import { CategoriesPage } from './CategoriesPage'

vi.mock('./categoriesApi', () => ({
  fetchCategories: vi.fn(),
  createCategory: vi.fn(),
  updateCategory: vi.fn(),
  archiveCategory: vi.fn(),
  restoreCategory: vi.fn(),
  deleteCategory: vi.fn(),
}))

describe('CategoriesPage', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    vi.mocked(categoriesApi.fetchCategories).mockResolvedValue([
      {
        id: 1,
        user_id: 1,
        name: 'Pengembangan Software',
        color: '#6D28D9',
        icon: 'code-2',
        archived_at: null,
        total_tasks_count: 4,
        completed_tasks_count: 2,
        active_projects_count: 1,
        created_at: '2026-12-09T00:00:00Z',
        updated_at: '2026-12-09T00:00:00Z',
      },
    ])
  })

  it('menampilkan daftar kategori beserta statistik tugas dan proyek', async () => {
    const qc = new QueryClient({ defaultOptions: { queries: { retry: false } } })

    render(
      <QueryClientProvider client={qc}>
        <CategoriesPage />
      </QueryClientProvider>
    )

    await waitFor(() => {
      expect(screen.getByText('Pengembangan Software')).toBeInTheDocument()
    })
    expect(screen.getByText('4')).toBeInTheDocument()
    expect(screen.getByText('2')).toBeInTheDocument()
  })
})
