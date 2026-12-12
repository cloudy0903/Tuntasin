import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import {
  Archive,
  ArrowLeft,
  CheckCircle2,
  Circle,
  Flag,
  Plus,
  Trash2,
} from 'lucide-react'
import { useState, type FormEvent } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { toast } from 'sonner'
import { Badge } from '@/components/ui/Badge'
import { Button } from '@/components/ui/Button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/Card'
import { Input } from '@/components/ui/Input'
import { fetchCategories } from '@/features/categories/categoriesApi'
import { TaskFormModal } from '@/features/tasks/TaskFormModal'
import { completeTask, reopenTask } from '@/features/tasks/tasksApi'
import { ApiError } from '@/lib/api'
import {
  archiveProject,
  createMilestone,
  deleteMilestone,
  fetchProject,
  fetchProjects,
  updateMilestone,
} from './projectsApi'

export function ProjectDetailPage() {
  const { id } = useParams<{ id: string }>()
  const projectId = Number(id)
  const navigate = useNavigate()
  const queryClient = useQueryClient()

  const [taskModalOpen, setTaskModalOpen] = useState(false)
  const [msTitle, setMsTitle] = useState('')
  const [msDate, setMsDate] = useState('')

  const { data: project, isLoading } = useQuery({
    queryKey: ['project', projectId],
    queryFn: () => fetchProject(projectId),
    enabled: Number.isFinite(projectId),
  })

  const { data: categories = [] } = useQuery({
    queryKey: ['categories', false],
    queryFn: () => fetchCategories(false),
  })

  const { data: projects = [] } = useQuery({
    queryKey: ['projects'],
    queryFn: () => fetchProjects(),
  })

  function invalidate() {
    queryClient.invalidateQueries({ queryKey: ['project', projectId] })
    queryClient.invalidateQueries({ queryKey: ['projects'] })
    queryClient.invalidateQueries({ queryKey: ['dashboard'] })
    queryClient.invalidateQueries({ queryKey: ['calendar'] })
  }

  const addMilestoneMut = useMutation({
    mutationFn: () =>
      createMilestone(projectId, {
        title: msTitle.trim(),
        target_date: msDate || null,
      }),
    onSuccess: () => {
      setMsTitle('')
      setMsDate('')
      toast.success('Milestone ditambahkan.')
      invalidate()
    },
    onError: (err) => toast.error(err instanceof ApiError ? err.message : 'Gagal tambah milestone.'),
  })

  if (isLoading || !project) {
    return <div className="p-6 text-sm text-ink-muted">Memuat detail proyek...</div>
  }

  function handleMilestoneSubmit(e: FormEvent) {
    e.preventDefault()
    if (!msTitle.trim()) return
    addMilestoneMut.mutate()
  }

  return (
    <div className="mx-auto max-w-6xl space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <Link
            to="/projects"
            className="mb-2 inline-flex items-center gap-1.5 text-xs font-medium text-ink-muted hover:text-ink"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            Kembali ke Projects
          </Link>
          <div className="flex flex-wrap items-center gap-2">
            <h1 className="text-2xl font-bold tracking-tight text-ink">{project.name}</h1>
            <Badge variant="brand">{project.status}</Badge>
            <Badge>{project.priority}</Badge>
          </div>
          {project.description && (
            <p className="mt-1 text-sm text-ink-secondary">{project.description}</p>
          )}
        </div>

        <div className="flex items-center gap-2">
          <Button
            variant="secondary"
            size="sm"
            onClick={async () => {
              await archiveProject(project.id)
              toast.success('Proyek diarsipkan.')
              invalidate()
              navigate('/projects')
            }}
          >
            <Archive className="h-4 w-4" />
            Arsipkan
          </Button>
          <Button size="sm" onClick={() => setTaskModalOpen(true)}>
            <Plus className="h-4 w-4" />
            Tambah Tugas
          </Button>
        </div>
      </div>

      {/* Progress Bar Card */}
      <Card>
        <CardContent className="p-5">
          <div className="flex items-center justify-between text-sm tabular-nums">
            <span className="font-medium text-ink">Progres Penyelesaian Proyek</span>
            <span className="font-bold text-brand">{project.progress}%</span>
          </div>
          <div className="mt-2.5 h-2.5 w-full overflow-hidden rounded-full bg-surface-elevated">
            <div
              className="h-full rounded-full bg-brand transition-all"
              style={{ width: `${project.progress}%` }}
            />
          </div>
          <p className="mt-2 text-xs text-ink-muted tabular-nums">
            {project.completed_tasks_count ?? 0} dari {project.active_tasks_count ?? 0} tugas aktif
            selesai.
          </p>
        </CardContent>
      </Card>

      <div className="grid gap-6 lg:grid-cols-3">
        {/* Project Tasks */}
        <Card className="lg:col-span-2">
          <CardHeader>
            <CardTitle>Daftar Tugas Proyek</CardTitle>
          </CardHeader>
          <CardContent>
            {(project.tasks ?? []).length === 0 ? (
              <p className="py-6 text-center text-xs text-ink-muted">
                Belum ada tugas dalam proyek ini.
              </p>
            ) : (
              <div className="divide-y divide-line">
                {(project.tasks ?? []).map((task) => (
                  <div key={task.id} className="flex items-center justify-between gap-3 py-3">
                    <button
                      type="button"
                      onClick={async () => {
                        if (task.status === 'completed') {
                          await reopenTask(task.id)
                        } else {
                          await completeTask(task.id)
                        }
                        invalidate()
                      }}
                      className="flex min-w-0 flex-1 items-center gap-2.5 text-left cursor-pointer"
                    >
                      {task.status === 'completed' ? (
                        <CheckCircle2 className="h-4.5 w-4.5 shrink-0 text-success" />
                      ) : (
                        <Circle className="h-4.5 w-4.5 shrink-0 text-ink-muted" />
                      )}
                      <span
                        className={`truncate text-sm ${
                          task.status === 'completed' ? 'line-through text-ink-muted' : 'text-ink'
                        }`}
                      >
                        {task.title}
                      </span>
                    </button>
                    <Badge variant={task.is_overdue ? 'danger' : 'default'}>
                      {task.is_overdue ? 'Overdue' : task.priority}
                    </Badge>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>

        {/* Project Milestones */}
        <Card>
          <CardHeader>
            <div className="flex items-center gap-2">
              <Flag className="h-4 w-4 text-brand" />
              <CardTitle>Milestones</CardTitle>
            </div>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="space-y-2">
              {(project.milestones ?? []).length === 0 ? (
                <p className="text-xs text-ink-muted">Belum ada milestone.</p>
              ) : (
                (project.milestones ?? []).map((ms) => (
                  <div
                    key={ms.id}
                    className="flex items-start justify-between gap-2 rounded-lg border border-line p-2.5"
                  >
                    <button
                      type="button"
                      onClick={async () => {
                        await updateMilestone(project.id, ms.id, {
                          status: ms.status === 'completed' ? 'pending' : 'completed',
                        })
                        invalidate()
                      }}
                      className="flex min-w-0 flex-1 items-start gap-2 text-left cursor-pointer"
                    >
                      {ms.status === 'completed' ? (
                        <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-success" />
                      ) : (
                        <Circle className="mt-0.5 h-4 w-4 shrink-0 text-ink-muted" />
                      )}
                      <div className="min-w-0">
                        <p
                          className={`text-xs font-medium ${
                            ms.status === 'completed' ? 'line-through text-ink-muted' : 'text-ink'
                          }`}
                        >
                          {ms.title}
                        </p>
                        {ms.target_date && (
                          <p className="text-[11px] text-ink-muted tabular-nums">
                            Target: {ms.target_date}
                          </p>
                        )}
                      </div>
                    </button>
                    <button
                      type="button"
                      onClick={async () => {
                        await deleteMilestone(project.id, ms.id)
                        invalidate()
                      }}
                      className="rounded p-1 text-ink-muted hover:text-danger cursor-pointer"
                      aria-label={`Hapus milestone ${ms.title}`}
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                ))
              )}
            </div>

            <form onSubmit={handleMilestoneSubmit} className="space-y-2 border-t border-line pt-3">
              <Input
                placeholder="Judul milestone baru..."
                value={msTitle}
                onChange={(e) => setMsTitle(e.target.value)}
              />
              <div className="flex gap-2">
                <Input type="date" value={msDate} onChange={(e) => setMsDate(e.target.value)} />
                <Button type="submit" size="sm" isLoading={addMilestoneMut.isPending}>
                  Tambah
                </Button>
              </div>
            </form>
          </CardContent>
        </Card>
      </div>

      <TaskFormModal
        open={taskModalOpen}
        onClose={() => setTaskModalOpen(false)}
        categories={categories}
        projects={projects}
        defaultProjectId={project.id}
      />
    </div>
  )
}
