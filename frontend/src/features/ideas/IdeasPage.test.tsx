import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { render, screen, waitFor } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import * as categoriesApi from '@/features/categories/categoriesApi'
import * as ideasApi from './ideasApi'
import { IdeasPage } from './IdeasPage'

vi.mock('./ideasApi', () => ({
  fetchIdeas: vi.fn(),
  createIdea: vi.fn(),
  updateIdea: vi.fn(),
  archiveIdea: vi.fn(),
  deleteIdea: vi.fn(),
  convertIdeaToTask: vi.fn(),
  convertIdeaToProject: vi.fn(),
}))

vi.mock('@/features/categories/categoriesApi', () => ({
  fetchCategories: vi.fn(),
}))

describe('IdeasPage', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    vi.mocked(categoriesApi.fetchCategories).mockResolvedValue([])
    vi.mocked(ideasApi.fetchIdeas).mockResolvedValue([
      {
        id: 1,
        user_id: 1,
        category_id: null,
        title: 'Template Review Mingguan',
        description: 'Format evaluasi mingguan untuk refleksi produktivitas.',
        status: 'developing',
        notes: 'Masukkan metrik tugas selesai dan target minggu depan.',
        converted_task_id: null,
        converted_project_id: null,
        archived_at: null,
        tags: [{ id: 1, name: 'refleksi', color: '#6D28D9' }],
        created_at: '2026-12-09T00:00:00Z',
        updated_at: '2026-12-09T00:00:00Z',
      },
    ])
  })

  it('menampilkan daftar ide, tag, dan tombol konversi', async () => {
    const qc = new QueryClient({ defaultOptions: { queries: { retry: false } } })

    render(
      <MemoryRouter>
        <QueryClientProvider client={qc}>
          <IdeasPage />
        </QueryClientProvider>
      </MemoryRouter>
    )

    await waitFor(() => {
      expect(screen.getByText('Template Review Mingguan')).toBeInTheDocument()
    })
    expect(screen.getByText('refleksi')).toBeInTheDocument()
    expect(screen.getByRole('button', { name: /Jadikan Tugas/i })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: /Jadikan Proyek/i })).toBeInTheDocument()
  })
})
