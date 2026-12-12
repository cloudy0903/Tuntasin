import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { render, screen, waitFor } from '@testing-library/react'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import * as archiveApi from './archiveApi'
import { ArchivePage } from './ArchivePage'

vi.mock('./archiveApi', () => ({
  fetchArchiveItems: vi.fn(),
  restoreArchivedItem: vi.fn(),
  permanentDeleteArchivedItem: vi.fn(),
}))

describe('ArchivePage', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    vi.mocked(archiveApi.fetchArchiveItems).mockResolvedValue([
      {
        type: 'project',
        id: 7,
        title: 'Proyek Lama 2025',
        description: 'Arsip proyek selesai.',
        status: 'archived',
        archived_at: '2026-12-08T10:00:00Z',
      },
    ])
  })

  it('menampilkan item arsip dengan aksi Pulihkan dan Hapus Permanen', async () => {
    const qc = new QueryClient({ defaultOptions: { queries: { retry: false } } })

    render(
      <QueryClientProvider client={qc}>
        <ArchivePage />
      </QueryClientProvider>
    )

    await waitFor(() => {
      expect(screen.getByText('Proyek Lama 2025')).toBeInTheDocument()
    })
    expect(screen.getByRole('button', { name: /Pulihkan/i })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: /Hapus Permanen/i })).toBeInTheDocument()
  })
})
