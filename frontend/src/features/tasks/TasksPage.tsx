import { useQuery, useQueryClient } from '@tanstack/react-query'
import { CheckCircle2, Circle, Clock, FolderKanban, Plus, Search } from 'lucide-react'
import { useEffect, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { toast } from 'sonner'
import { Badge } from '@/components/ui/Badge'
import { Button } from '@/components/ui/Button'
import { Card, CardContent } from '@/components/ui/Card'
import { Input } from '@/components/ui/Input'
import { fetchCategories } from '@/features/categories/categoriesApi'
import { fetchProjects } from '@/features/projects/projectsApi'
import type { Priority, Task } from '@/types/work'
import { TaskDetailDrawer } from './TaskDetailDrawer'
import { TaskFormModal } from './TaskFormModal'
import { completeTask, fetchTasks, reopenTask, type TaskQueryParams } from './tasksApi'

const VIEW_TABS: { value: NonNullable<TaskQueryParams['view']>; label: string }[] = [
  { value: 'all', label: 'Semua' },
  { value: 'my_day', label: 'Hari Ini' },
  { value: 'upcoming', label: 'Mendatang' },
  { value: 'overdue', label: 'Terlambat' },
  { value: 'completed', label: 'Selesai' },
]

const PRIORITY_BADGE: Record<Priority, 'default' | 'brand' | 'warning' | 'danger'> = {
  low: 'default',
  medium: 'brand',
  high: 'warning',
  urgent: 'danger',
}

export function TasksPage({ inboxOnly = false }: { inboxOnly?: boolean }) {
  const queryClient = useQueryClient()
  const [searchParams, setSearchParams] = useSearchParams()
  const [view, setView] = useState<NonNullable<TaskQueryParams['view']>>(inboxOnly ? 'inbox' : 'all')
  const [search, setSearch] = useState('')
  const [categoryId, setCategoryId] = useState('')
  const [projectId, setProjectId] = useState('')
  const [priority, setPriority] = useState('')

  const [formOpen, setFormOpen] = useState(false)
  const [editingTask, setEditingTask] = useState<Task | null>(null)
  const [selectedTaskId, setSelectedTaskId] = useState<number | null>(null)

  useEffect(() => {
    if (searchParams.get('new') === '1') {
      setEditingTask(null)
      setFormOpen(true)
      const next = new URLSearchParams(searchParams)
      next.delete('new')
      setSearchParams(next, { replace: true })
    }
  }, [searchParams, setSearchParams])

  const activeView = inboxOnly ? 'inbox' : view

  const { data: tasksRes, isLoading } = useQuery({
    queryKey: ['tasks', activeView, search, categoryId, projectId, priority],
    queryFn: () =>
      fetchTasks({
        view: activeView,
        search: search.trim() || undefined,
        category_id: categoryId ? Number(categoryId) : undefined,
        project_id: projectId ? Number(projectId) : undefined,
        priority: (priority as Priority) || undefined,
      }),
  })

  const { data: categories = [] } = useQuery({
    queryKey: ['categories', false],
    queryFn: () => fetchCategories(false),
  })

  const { data: projects = [] } = useQuery({
    queryKey: ['projects'],
    queryFn: () => fetchProjects(),
  })

  const tasks = tasksRes?.data ?? []

  async function handleToggleComplete(task: Task) {
    if (task.status === 'completed') {
      await reopenTask(task.id)
      toast.success('Tugas dibuka kembali.')
    } else {
      await completeTask(task.id)
      toast.success('Tugas selesai.')
    }
    queryClient.invalidateQueries({ queryKey: ['tasks'] })
    queryClient.invalidateQueries({ queryKey: ['dashboard'] })
    queryClient.invalidateQueries({ queryKey: ['projects'] })
  }

  return (
    <div className="mx-auto max-w-6xl space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-ink">
            {inboxOnly ? 'My Inbox' : 'My Tasks'}
          </h1>
          <p className="mt-1 text-sm text-ink-secondary">
            {inboxOnly
              ? 'Daftar tugas cepat yang belum dikaitkan dengan proyek.'
              : 'Kelola seluruh tugas, prioritas, deadline, dan subtugas Anda.'}
          </p>
        </div>
        <Button
          onClick={() => {
            setEditingTask(null)
            setFormOpen(true)
          }}
        >
          <Plus className="h-4 w-4" aria-hidden="true" />
          Tambah Tugas
        </Button>
      </div>

      {/* Unified Page-Level Control Bar */}
      <div className="space-y-3 rounded-xl border border-line bg-surface p-3.5">
        {!inboxOnly && (
          <div className="flex flex-wrap gap-1.5">
            {VIEW_TABS.map((tab) => (
              <button
                key={tab.value}
                type="button"
                onClick={() => setView(tab.value)}
                className={`rounded-lg px-3 py-1.5 text-xs font-medium transition-colors cursor-pointer ${
                  view === tab.value
                    ? 'bg-brand text-white'
                    : 'text-ink-secondary hover:bg-surface-elevated hover:text-ink'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>
        )}

        <div className="grid gap-2.5 sm:grid-cols-2 lg:grid-cols-4">
          <div className="relative">
            <Search className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-ink-muted" />
            <Input
              placeholder="Cari judul atau deskripsi..."
              className="pl-9"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>

          <select
            aria-label="Filter kategori"
            className="h-10 rounded-lg border border-line bg-surface px-3 text-sm text-ink"
            value={categoryId}
            onChange={(e) => setCategoryId(e.target.value)}
          >
            <option value="">Semua Kategori</option>
            {categories.map((c) => (
              <option key={c.id} value={c.id}>
                {c.name}
              </option>
            ))}
          </select>

          {!inboxOnly && (
            <select
              aria-label="Filter proyek"
              className="h-10 rounded-lg border border-line bg-surface px-3 text-sm text-ink"
              value={projectId}
              onChange={(e) => setProjectId(e.target.value)}
            >
              <option value="">Semua Proyek</option>
              {projects.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.name}
                </option>
              ))}
            </select>
          )}

          <select
            aria-label="Filter prioritas"
            className="h-10 rounded-lg border border-line bg-surface px-3 text-sm text-ink"
            value={priority}
            onChange={(e) => setPriority(e.target.value)}
          >
            <option value="">Semua Prioritas</option>
            <option value="urgent">Urgent</option>
            <option value="high">High</option>
            <option value="medium">Medium</option>
            <option value="low">Low</option>
          </select>
        </div>
      </div>

      {isLoading ? (
        <div className="space-y-2.5">
          {Array.from({ length: 5 }).map((_, i) => (
            <div key={i} className="h-16 animate-pulse rounded-xl border border-line bg-surface" />
          ))}
        </div>
      ) : tasks.length === 0 ? (
        <Card>
          <CardContent className="flex flex-col items-center py-14 text-center">
            <CheckCircle2 className="mb-3 h-8 w-8 text-ink-muted" />
            <p className="text-sm font-semibold text-ink">Belum ada tugas pada tampilan ini</p>
            <p className="mt-1 text-xs text-ink-secondary">
              Tambahkan tugas baru atau ubah filter untuk melihat pekerjaan lainnya.
            </p>
            <Button
              className="mt-4"
              onClick={() => {
                setEditingTask(null)
                setFormOpen(true)
              }}
            >
              Tambah Tugas
            </Button>
          </CardContent>
        </Card>
      ) : (
        <div className="divide-y divide-line overflow-hidden rounded-xl border border-line bg-surface">
          {tasks.map((task) => (
            <div
              key={task.id}
              className="flex items-start justify-between gap-3 px-4 py-3.5 transition-colors hover:bg-surface-elevated/60"
            >
              <div className="flex min-w-0 flex-1 items-start gap-3">
                <button
                  type="button"
                  onClick={() => void handleToggleComplete(task)}
                  className="mt-0.5 shrink-0 text-ink-muted hover:text-brand cursor-pointer"
                  aria-label={task.status === 'completed' ? 'Buka kembali tugas' : 'Tandai selesai'}
                >
                  {task.status === 'completed' ? (
                    <CheckCircle2 className="h-5 w-5 text-success" />
                  ) : (
                    <Circle className="h-5 w-5" />
                  )}
                </button>

                <button
                  type="button"
                  onClick={() => setSelectedTaskId(task.id)}
                  className="min-w-0 flex-1 text-left cursor-pointer"
                >
                  <p
                    className={`truncate text-sm font-medium ${
                      task.status === 'completed' ? 'line-through text-ink-muted' : 'text-ink'
                    }`}
                  >
                    {task.title}
                  </p>
                  <div className="mt-1 flex flex-wrap items-center gap-2 text-xs text-ink-muted">
                    {task.category && (
                      <span className="inline-flex items-center gap-1">
                        <span
                          className="h-2 w-2 rounded-full"
                          style={{ backgroundColor: task.category.color }}
                        />
                        {task.category.name}
                      </span>
                    )}
                    {task.project && (
                      <span className="inline-flex items-center gap-1">
                        <FolderKanban className="h-3 w-3" />
                        {task.project.name}
                      </span>
                    )}
                    {task.due_date && (
                      <span
                        className={`inline-flex items-center gap-1 tabular-nums ${
                          task.is_overdue ? 'font-medium text-danger' : ''
                        }`}
                      >
                        <Clock className="h-3 w-3" />
                        {new Date(task.due_date).toLocaleDateString('id-ID', {
                          day: '2-digit',
                          month: 'short',
                          hour: '2-digit',
                          minute: '2-digit',
                        })}
                      </span>
                    )}
                    {(task.subtasks_count ?? 0) > 0 && (
                      <span className="tabular-nums">
                        Subtask {task.completed_subtasks_count ?? 0}/{task.subtasks_count}
                      </span>
                    )}
                  </div>
                </button>
              </div>

              <div className="flex shrink-0 items-center gap-1.5">
                {task.is_overdue && <Badge variant="danger">Overdue</Badge>}
                <Badge variant={PRIORITY_BADGE[task.priority]}>{task.priority}</Badge>
              </div>
            </div>
          ))}
        </div>
      )}

      <TaskFormModal
        open={formOpen}
        onClose={() => setFormOpen(false)}
        task={editingTask}
        categories={categories}
        projects={projects}
      />

      <TaskDetailDrawer
        taskId={selectedTaskId}
        onClose={() => setSelectedTaskId(null)}
        onEdit={(task) => {
          setEditingTask(task)
          setFormOpen(true)
        }}
      />
    </div>
  )
}
