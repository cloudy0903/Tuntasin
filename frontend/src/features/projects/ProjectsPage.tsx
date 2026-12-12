import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { Calendar, FolderKanban, Plus } from 'lucide-react'
import { useState, type FormEvent } from 'react'
import { Link } from 'react-router-dom'
import { toast } from 'sonner'
import { Badge } from '@/components/ui/Badge'
import { Button } from '@/components/ui/Button'
import { Card, CardContent } from '@/components/ui/Card'
import { Input } from '@/components/ui/Input'
import { Label } from '@/components/ui/Label'
import { Modal } from '@/components/ui/Modal'
import { fetchCategories } from '@/features/categories/categoriesApi'
import { ApiError } from '@/lib/api'
import type { Priority, ProjectStatus } from '@/types/work'
import { createProject, fetchProjects } from './projectsApi'

const STATUS_LABEL: Record<ProjectStatus, string> = {
  planning: 'Planning',
  active: 'Active',
  on_hold: 'On Hold',
  completed: 'Completed',
  archived: 'Archived',
}

export function ProjectsPage() {
  const queryClient = useQueryClient()
  const [statusFilter, setStatusFilter] = useState('')
  const [modalOpen, setModalOpen] = useState(false)

  const [name, setName] = useState('')
  const [description, setDescription] = useState('')
  const [categoryId, setCategoryId] = useState('')
  const [status, setStatus] = useState<ProjectStatus>('active')
  const [priority, setPriority] = useState<Priority>('medium')
  const [startDate, setStartDate] = useState('')
  const [targetDate, setTargetDate] = useState('')

  const { data: projects = [], isLoading } = useQuery({
    queryKey: ['projects', statusFilter],
    queryFn: () => fetchProjects({ status: statusFilter || undefined }),
  })

  const { data: categories = [] } = useQuery({
    queryKey: ['categories', false],
    queryFn: () => fetchCategories(false),
  })

  const createMut = useMutation({
    mutationFn: () =>
      createProject({
        name: name.trim(),
        description: description.trim() || null,
        category_id: categoryId ? Number(categoryId) : null,
        status,
        priority,
        start_date: startDate || null,
        target_completion_date: targetDate || null,
      }),
    onSuccess: () => {
      toast.success('Proyek berhasil dibuat.')
      queryClient.invalidateQueries({ queryKey: ['projects'] })
      queryClient.invalidateQueries({ queryKey: ['dashboard'] })
      setModalOpen(false)
      setName('')
      setDescription('')
      setStartDate('')
      setTargetDate('')
    },
    onError: (err) => toast.error(err instanceof ApiError ? err.message : 'Gagal membuat proyek.'),
  })

  function handleSubmit(e: FormEvent) {
    e.preventDefault()
    if (!name.trim()) return
    createMut.mutate()
  }

  return (
    <div className="mx-auto max-w-6xl space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-ink">Projects</h1>
          <p className="mt-1 text-sm text-ink-secondary">
            Pantau progres setiap proyek, kumpulan tugas, dan milestone pencapaian.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <select
            aria-label="Filter status proyek"
            className="h-9.5 rounded-lg border border-line bg-surface px-3 text-sm text-ink"
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
          >
            <option value="">Semua Status</option>
            <option value="planning">Planning</option>
            <option value="active">Active</option>
            <option value="on_hold">On Hold</option>
            <option value="completed">Completed</option>
          </select>

          <Button onClick={() => setModalOpen(true)}>
            <Plus className="h-4 w-4" aria-hidden="true" />
            Buat Proyek
          </Button>
        </div>
      </div>

      {isLoading ? (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {Array.from({ length: 3 }).map((_, i) => (
            <div key={i} className="h-44 animate-pulse rounded-xl border border-line bg-surface" />
          ))}
        </div>
      ) : projects.length === 0 ? (
        <Card>
          <CardContent className="flex flex-col items-center py-14 text-center">
            <FolderKanban className="mb-3 h-8 w-8 text-ink-muted" />
            <p className="text-sm font-semibold text-ink">Belum ada proyek aktif</p>
            <p className="mt-1 text-xs text-ink-secondary">
              Buat proyek untuk menyatukan tugas-tugas terkait dan memantau progresnya otomatis.
            </p>
            <Button className="mt-4" onClick={() => setModalOpen(true)}>
              Buat Proyek Pertama
            </Button>
          </CardContent>
        </Card>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {projects.map((project) => (
            <Link key={project.id} to={`/projects/${project.id}`} className="group block">
              <Card className="h-full transition-colors group-hover:border-brand/40">
                <CardContent className="flex h-full flex-col justify-between gap-4 p-5">
                  <div>
                    <div className="flex items-center justify-between gap-2">
                      <Badge variant={project.status === 'completed' ? 'success' : 'brand'}>
                        {STATUS_LABEL[project.status]}
                      </Badge>
                      <Badge>{project.priority}</Badge>
                    </div>

                    <h3 className="mt-3 text-base font-semibold tracking-tight text-ink group-hover:text-brand">
                      {project.name}
                    </h3>
                    {project.description && (
                      <p className="mt-1 line-clamp-2 text-xs text-ink-secondary">
                        {project.description}
                      </p>
                    )}
                  </div>

                  <div className="space-y-2.5">
                    <div className="flex items-center justify-between text-xs tabular-nums">
                      <span className="text-ink-muted">
                        {project.completed_tasks_count ?? 0}/{project.active_tasks_count ?? 0} tugas
                      </span>
                      <span className="font-semibold text-ink">{project.progress}%</span>
                    </div>
                    <div className="h-1.5 w-full overflow-hidden rounded-full bg-surface-elevated">
                      <div
                        className="h-full rounded-full bg-brand transition-all"
                        style={{ width: `${project.progress}%` }}
                      />
                    </div>
                    <div className="flex items-center justify-between pt-1 text-[11px] text-ink-muted">
                      <span>{project.category?.name ?? 'Tanpa kategori'}</span>
                      {project.target_completion_date && (
                        <span className="inline-flex items-center gap-1 tabular-nums">
                          <Calendar className="h-3 w-3" />
                          {project.target_completion_date}
                        </span>
                      )}
                    </div>
                  </div>
                </CardContent>
              </Card>
            </Link>
          ))}
        </div>
      )}

      <Modal open={modalOpen} onClose={() => setModalOpen(false)} title="Proyek Baru" size="lg">
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="space-y-1.5">
            <Label htmlFor="proj-name">Nama Proyek *</Label>
            <Input
              id="proj-name"
              placeholder="Contoh: Pengembangan Aplikasi Tuntasin"
              value={name}
              onChange={(e) => setName(e.target.value)}
              required
            />
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="proj-desc">Deskripsi</Label>
            <textarea
              id="proj-desc"
              rows={2}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              className="w-full rounded-lg border border-line bg-surface px-3.5 py-2 text-sm text-ink"
            />
          </div>

          <div className="grid gap-4 sm:grid-cols-3">
            <div className="space-y-1.5">
              <Label htmlFor="proj-cat">Kategori</Label>
              <select
                id="proj-cat"
                className="flex h-10 w-full rounded-lg border border-line bg-surface px-3 text-sm text-ink"
                value={categoryId}
                onChange={(e) => setCategoryId(e.target.value)}
              >
                <option value="">Tanpa kategori</option>
                {categories.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name}
                  </option>
                ))}
              </select>
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="proj-status">Status</Label>
              <select
                id="proj-status"
                className="flex h-10 w-full rounded-lg border border-line bg-surface px-3 text-sm text-ink"
                value={status}
                onChange={(e) => setStatus(e.target.value as ProjectStatus)}
              >
                <option value="planning">Planning</option>
                <option value="active">Active</option>
                <option value="on_hold">On Hold</option>
                <option value="completed">Completed</option>
              </select>
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="proj-prio">Prioritas</Label>
              <select
                id="proj-prio"
                className="flex h-10 w-full rounded-lg border border-line bg-surface px-3 text-sm text-ink"
                value={priority}
                onChange={(e) => setPriority(e.target.value as Priority)}
              >
                <option value="low">Low</option>
                <option value="medium">Medium</option>
                <option value="high">High</option>
                <option value="urgent">Urgent</option>
              </select>
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-1.5">
              <Label htmlFor="proj-start">Tanggal Mulai</Label>
              <Input
                id="proj-start"
                type="date"
                value={startDate}
                onChange={(e) => setStartDate(e.target.value)}
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="proj-target">Target Selesai</Label>
              <Input
                id="proj-target"
                type="date"
                value={targetDate}
                onChange={(e) => setTargetDate(e.target.value)}
              />
            </div>
          </div>

          <div className="flex justify-end gap-2 pt-2">
            <Button type="button" variant="secondary" onClick={() => setModalOpen(false)}>
              Batal
            </Button>
            <Button type="submit" isLoading={createMut.isPending}>
              Buat Proyek
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  )
}
