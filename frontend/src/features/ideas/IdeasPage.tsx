import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import {
  Archive,
  CheckSquare,
  FolderKanban,
  Lightbulb,
  Pencil,
  Plus,
  Search,
  Tag as TagIcon,
  Trash2,
} from 'lucide-react'
import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { toast } from 'sonner'
import { Badge } from '@/components/ui/Badge'
import { Button } from '@/components/ui/Button'
import { Card } from '@/components/ui/Card'
import { ConfirmDialog } from '@/components/ui/ConfirmDialog'
import { Input } from '@/components/ui/Input'
import { fetchCategories } from '@/features/categories/categoriesApi'
import type { Idea, IdeaStatus } from '@/types/work'
import { IdeaFormModal } from './IdeaFormModal'
import {
  archiveIdea,
  convertIdeaToProject,
  convertIdeaToTask,
  createIdea,
  deleteIdea,
  fetchIdeas,
  updateIdea,
  type IdeaPayload,
} from './ideasApi'

const STATUS_TABS: { value: string; label: string }[] = [
  { value: 'all', label: 'Semua' },
  { value: 'inbox', label: 'Inbox' },
  { value: 'developing', label: 'Developing' },
  { value: 'implemented', label: 'Implemented' },
]

const STATUS_BADGE: Record<IdeaStatus, { label: string; variant: 'default' | 'brand' | 'success' | 'warning' }> = {
  inbox: { label: 'Inbox', variant: 'default' },
  developing: { label: 'Developing', variant: 'warning' },
  implemented: { label: 'Implemented', variant: 'success' },
  archived: { label: 'Archived', variant: 'default' },
}

export function IdeasPage() {
  const queryClient = useQueryClient()
  const navigate = useNavigate()

  const [statusFilter, setStatusFilter] = useState('all')
  const [categoryFilter, setCategoryFilter] = useState('')
  const [search, setSearch] = useState('')
  const [modalOpen, setModalOpen] = useState(false)
  const [editingIdea, setEditingIdea] = useState<Idea | null>(null)
  const [deletingIdea, setDeletingIdea] = useState<Idea | null>(null)

  const { data: categories = [] } = useQuery({
    queryKey: ['categories'],
    queryFn: () => fetchCategories(),
  })

  const { data: ideas = [], isLoading } = useQuery({
    queryKey: ['ideas', statusFilter, categoryFilter, search],
    queryFn: () =>
      fetchIdeas({
        status: statusFilter,
        category_id: categoryFilter || undefined,
        search: search || undefined,
      }),
  })

  const invalidateAll = () => {
    queryClient.invalidateQueries({ queryKey: ['ideas'] })
    queryClient.invalidateQueries({ queryKey: ['tasks'] })
    queryClient.invalidateQueries({ queryKey: ['projects'] })
    queryClient.invalidateQueries({ queryKey: ['dashboard'] })
  }

  const saveMutation = useMutation({
    mutationFn: (payload: IdeaPayload) =>
      editingIdea ? updateIdea(editingIdea.id, payload) : createIdea(payload),
    onSuccess: () => {
      toast.success(editingIdea ? 'Ide berhasil diperbarui.' : 'Ide berhasil disimpan.')
      setModalOpen(false)
      setEditingIdea(null)
      invalidateAll()
    },
    onError: (err: Error) => toast.error(err.message),
  })

  const convertTaskMutation = useMutation({
    mutationFn: (idea: Idea) => convertIdeaToTask(idea.id, { priority: 'medium' }),
    onSuccess: ({ task }) => {
      toast.success(`Ide dikonversi ke tugas "${task.title}" (catatan sumber tetap aman).`)
      invalidateAll()
    },
    onError: (err: Error) => toast.error(err.message),
  })

  const convertProjectMutation = useMutation({
    mutationFn: (idea: Idea) => convertIdeaToProject(idea.id, { priority: 'medium', status: 'planning' }),
    onSuccess: ({ project }) => {
      toast.success(`Ide dikonversi ke proyek "${project.name}" (catatan sumber tetap aman).`)
      invalidateAll()
    },
    onError: (err: Error) => toast.error(err.message),
  })

  const archiveMutation = useMutation({
    mutationFn: (id: number) => archiveIdea(id),
    onSuccess: () => {
      toast.success('Ide diarsipkan.')
      invalidateAll()
    },
    onError: (err: Error) => toast.error(err.message),
  })

  const deleteMutation = useMutation({
    mutationFn: (id: number) => deleteIdea(id),
    onSuccess: () => {
      toast.success('Ide dihapus.')
      setDeletingIdea(null)
      invalidateAll()
    },
    onError: (err: Error) => toast.error(err.message),
  })

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-ink">Ideas & Notes</h1>
          <p className="text-sm text-ink-secondary">
            Tangkap ide tanpa deadline, kelola catatan, dan konversi ke tugas atau proyek kapan saja.
          </p>
        </div>
        <Button
          onClick={() => {
            setEditingIdea(null)
            setModalOpen(true)
          }}
        >
          <Plus className="h-4 w-4" aria-hidden="true" />
          Tambah Ide
        </Button>
      </div>

      {/* Filter bar */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex flex-wrap gap-1.5">
          {STATUS_TABS.map((tab) => (
            <button
              key={tab.value}
              type="button"
              onClick={() => setStatusFilter(tab.value)}
              className={`rounded-lg px-3 py-1.5 text-xs font-medium transition-colors cursor-pointer ${
                statusFilter === tab.value
                  ? 'bg-brand text-white'
                  : 'border border-line bg-surface text-ink-secondary hover:bg-surface-elevated hover:text-ink'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="relative flex-1 sm:w-60">
            <Search className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-ink-muted" />
            <Input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Cari ide atau tag..."
              className="pl-9"
            />
          </div>
          <select
            aria-label="Filter kategori"
            value={categoryFilter}
            onChange={(e) => setCategoryFilter(e.target.value)}
            className="h-10 rounded-lg border border-line bg-surface px-3 text-xs text-ink focus:border-brand focus:outline-none"
          >
            <option value="">Semua Kategori</option>
            {categories.map((cat) => (
              <option key={cat.id} value={cat.id}>
                {cat.name}
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* Ideas Grid */}
      {isLoading ? (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
          {[1, 2, 3].map((n) => (
            <div key={n} className="h-48 animate-pulse rounded-xl border border-line bg-surface" />
          ))}
        </div>
      ) : ideas.length === 0 ? (
        <Card className="flex flex-col items-center justify-center py-14 text-center">
          <div className="mb-3 flex h-12 w-12 items-center justify-center rounded-xl bg-brand-soft text-brand-strong">
            <Lightbulb className="h-6 w-6" />
          </div>
          <h2 className="text-base font-semibold text-ink">Belum ada ide tersimpan</h2>
          <p className="mt-1 max-w-sm text-sm text-ink-secondary">
            Mulai catat inspirasi, rencana fitur, atau catatan singkat sebelum berubah menjadi tugas nyata.
          </p>
          <Button
            className="mt-4"
            onClick={() => {
              setEditingIdea(null)
              setModalOpen(true)
            }}
          >
            <Plus className="h-4 w-4" />
            Catat Ide Pertama
          </Button>
        </Card>
      ) : (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
          {ideas.map((idea) => {
            const statusMeta = STATUS_BADGE[idea.status] ?? STATUS_BADGE.inbox
            return (
              <Card key={idea.id} className="flex flex-col justify-between gap-4 p-5">
                <div className="space-y-3">
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <Badge variant={statusMeta.variant}>{statusMeta.label}</Badge>
                      {idea.category && (
                        <span
                          className="inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[11px] font-medium"
                          style={{
                            backgroundColor: `${idea.category.color}18`,
                            color: idea.category.color,
                          }}
                        >
                          {idea.category.name}
                        </span>
                      )}
                    </div>
                    <div className="flex items-center gap-1">
                      <button
                        type="button"
                        onClick={() => {
                          setEditingIdea(idea)
                          setModalOpen(true)
                        }}
                        className="rounded-md p-1.5 text-ink-muted hover:bg-surface-elevated hover:text-ink cursor-pointer"
                        aria-label={`Edit ${idea.title}`}
                      >
                        <Pencil className="h-3.5 w-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => archiveMutation.mutate(idea.id)}
                        className="rounded-md p-1.5 text-ink-muted hover:bg-surface-elevated hover:text-ink cursor-pointer"
                        aria-label={`Arsipkan ${idea.title}`}
                        title="Arsipkan"
                      >
                        <Archive className="h-3.5 w-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => setDeletingIdea(idea)}
                        className="rounded-md p-1.5 text-ink-muted hover:bg-surface-elevated hover:text-danger cursor-pointer"
                        aria-label={`Hapus ${idea.title}`}
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </div>

                  <div>
                    <h3 className="text-base font-semibold text-ink">{idea.title}</h3>
                    {idea.description && (
                      <p className="mt-1 line-clamp-2 text-sm text-ink-secondary">{idea.description}</p>
                    )}
                    {idea.notes && (
                      <p className="mt-2 line-clamp-2 rounded-lg bg-surface-elevated px-2.5 py-2 text-xs text-ink-secondary">
                        {idea.notes}
                      </p>
                    )}
                  </div>

                  {idea.tags && idea.tags.length > 0 && (
                    <div className="flex flex-wrap gap-1.5">
                      {idea.tags.map((tag) => (
                        <span
                          key={tag.id}
                          className="inline-flex items-center gap-1 rounded-md border border-line bg-surface-elevated px-2 py-0.5 text-[11px] text-ink-secondary"
                        >
                          <TagIcon className="h-2.5 w-2.5" />
                          {tag.name}
                        </span>
                      ))}
                    </div>
                  )}

                  {(idea.converted_task || idea.converted_project) && (
                    <div className="flex flex-wrap gap-1.5 pt-1">
                      {idea.converted_task && (
                        <button
                          type="button"
                          onClick={() => navigate('/tasks')}
                          className="inline-flex items-center gap-1 rounded-md bg-brand-soft px-2 py-1 text-[11px] font-medium text-brand-strong hover:opacity-80 cursor-pointer"
                        >
                          <CheckSquare className="h-3 w-3" />
                          Task: {idea.converted_task.title}
                        </button>
                      )}
                      {idea.converted_project && (
                        <button
                          type="button"
                          onClick={() => navigate(`/projects/${idea.converted_project!.id}`)}
                          className="inline-flex items-center gap-1 rounded-md bg-emerald-500/10 px-2 py-1 text-[11px] font-medium text-emerald-700 dark:text-emerald-300 hover:opacity-80 cursor-pointer"
                        >
                          <FolderKanban className="h-3 w-3" />
                          Project: {idea.converted_project.name}
                        </button>
                      )}
                    </div>
                  )}
                </div>

                <div className="flex flex-wrap items-center gap-2 border-t border-line pt-3">
                  <Button
                    size="sm"
                    variant="secondary"
                    disabled={convertTaskMutation.isPending}
                    onClick={() => convertTaskMutation.mutate(idea)}
                  >
                    <CheckSquare className="h-3.5 w-3.5" />
                    Jadikan Tugas
                  </Button>
                  <Button
                    size="sm"
                    variant="secondary"
                    disabled={convertProjectMutation.isPending}
                    onClick={() => convertProjectMutation.mutate(idea)}
                  >
                    <FolderKanban className="h-3.5 w-3.5" />
                    Jadikan Proyek
                  </Button>
                </div>
              </Card>
            )
          })}
        </div>
      )}

      <IdeaFormModal
        open={modalOpen}
        onClose={() => {
          setModalOpen(false)
          setEditingIdea(null)
        }}
        onSubmit={async (payload) => {
          await saveMutation.mutateAsync(payload)
        }}
        initialData={editingIdea}
        categories={categories}
        submitting={saveMutation.isPending}
      />

      <ConfirmDialog
        open={Boolean(deletingIdea)}
        onClose={() => setDeletingIdea(null)}
        onConfirm={() => deletingIdea && deleteMutation.mutate(deletingIdea.id)}
        title="Hapus Ide?"
        description={`Ide "${deletingIdea?.title ?? ''}" akan dihapus. Tugas atau proyek yang sudah dikonversi tetap aman.`}
        confirmLabel="Hapus"
        isLoading={deleteMutation.isPending}
      />
    </div>
  )
}
