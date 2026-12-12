import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import {
  Archive,
  Calendar,
  CheckCircle2,
  Circle,
  FolderKanban,
  Pencil,
  Plus,
  Target,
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
import { fetchProjects } from '@/features/projects/projectsApi'
import type { Goal, GoalMilestone, GoalStatus } from '@/types/work'
import { GoalFormModal } from './GoalFormModal'
import {
  archiveGoal,
  createGoal,
  createGoalMilestone,
  deleteGoal,
  deleteGoalMilestone,
  fetchGoals,
  updateGoal,
  updateGoalMilestone,
  type GoalPayload,
} from './goalsApi'

const STATUS_META: Record<GoalStatus, { label: string; variant: 'default' | 'brand' | 'success' | 'warning' | 'danger' }> = {
  not_started: { label: 'Belum Dimulai', variant: 'default' },
  in_progress: { label: 'Berjalan', variant: 'brand' },
  completed: { label: 'Selesai', variant: 'success' },
  on_hold: { label: 'Ditunda', variant: 'warning' },
  cancelled: { label: 'Dibatalkan', variant: 'danger' },
}

export function GoalsPage() {
  const queryClient = useQueryClient()
  const navigate = useNavigate()

  const [typeFilter, setTypeFilter] = useState('all')
  const [statusFilter, setStatusFilter] = useState('all')
  const [modalOpen, setModalOpen] = useState(false)
  const [editingGoal, setEditingGoal] = useState<Goal | null>(null)
  const [deletingGoal, setDeletingGoal] = useState<Goal | null>(null)
  const [milestoneInputs, setMilestoneInputs] = useState<Record<number, string>>({})

  const { data: projects = [] } = useQuery({
    queryKey: ['projects'],
    queryFn: () => fetchProjects(),
  })

  const { data: goals = [], isLoading } = useQuery({
    queryKey: ['goals', typeFilter, statusFilter],
    queryFn: () => fetchGoals({ goal_type: typeFilter, status: statusFilter }),
  })

  const invalidate = () => {
    queryClient.invalidateQueries({ queryKey: ['goals'] })
    queryClient.invalidateQueries({ queryKey: ['dashboard'] })
  }

  const saveMutation = useMutation({
    mutationFn: (payload: GoalPayload) =>
      editingGoal ? updateGoal(editingGoal.id, payload) : createGoal(payload),
    onSuccess: () => {
      toast.success(editingGoal ? 'Target berhasil diperbarui.' : 'Target berhasil dibuat.')
      setModalOpen(false)
      setEditingGoal(null)
      invalidate()
    },
    onError: (err: Error) => toast.error(err.message),
  })

  const archiveMutation = useMutation({
    mutationFn: (id: number) => archiveGoal(id),
    onSuccess: () => {
      toast.success('Target diarsipkan.')
      invalidate()
    },
    onError: (err: Error) => toast.error(err.message),
  })

  const deleteMutation = useMutation({
    mutationFn: (id: number) => deleteGoal(id),
    onSuccess: () => {
      toast.success('Target dihapus.')
      setDeletingGoal(null)
      invalidate()
    },
    onError: (err: Error) => toast.error(err.message),
  })

  const addMilestoneMutation = useMutation({
    mutationFn: ({ goalId, title }: { goalId: number; title: string }) =>
      createGoalMilestone(goalId, { title }),
    onSuccess: (_, { goalId }) => {
      setMilestoneInputs((prev) => ({ ...prev, [goalId]: '' }))
      toast.success('Milestone ditambahkan.')
      invalidate()
    },
    onError: (err: Error) => toast.error(err.message),
  })

  const toggleMilestoneMutation = useMutation({
    mutationFn: ({ goalId, milestone }: { goalId: number; milestone: GoalMilestone }) =>
      updateGoalMilestone(goalId, milestone.id, { is_completed: !milestone.is_completed }),
    onSuccess: () => invalidate(),
    onError: (err: Error) => toast.error(err.message),
  })

  const deleteMilestoneMutation = useMutation({
    mutationFn: ({ goalId, milestoneId }: { goalId: number; milestoneId: number }) =>
      deleteGoalMilestone(goalId, milestoneId),
    onSuccess: () => invalidate(),
    onError: (err: Error) => toast.error(err.message),
  })

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-ink">Goals & Milestones</h1>
          <p className="text-sm text-ink-secondary">
            Kelola target jangka pendek & panjang, pecah menjadi milestone terukur, dan hubungkan ke proyek.
          </p>
        </div>
        <Button
          onClick={() => {
            setEditingGoal(null)
            setModalOpen(true)
          }}
        >
          <Plus className="h-4 w-4" aria-hidden="true" />
          Tambah Target
        </Button>
      </div>

      {/* Filters */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap gap-1.5">
          {[
            { value: 'all', label: 'Semua Tipe' },
            { value: 'short_term', label: 'Jangka Pendek' },
            { value: 'long_term', label: 'Jangka Panjang' },
          ].map((tab) => (
            <button
              key={tab.value}
              type="button"
              onClick={() => setTypeFilter(tab.value)}
              className={`rounded-lg px-3 py-1.5 text-xs font-medium transition-colors cursor-pointer ${
                typeFilter === tab.value
                  ? 'bg-brand text-white'
                  : 'border border-line bg-surface text-ink-secondary hover:bg-surface-elevated hover:text-ink'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        <select
          aria-label="Filter status target"
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          className="h-9 rounded-lg border border-line bg-surface px-3 text-xs text-ink focus:border-brand focus:outline-none"
        >
          <option value="all">Semua Status</option>
          <option value="not_started">Belum Dimulai</option>
          <option value="in_progress">Berjalan</option>
          <option value="completed">Selesai</option>
          <option value="on_hold">Ditunda</option>
          <option value="cancelled">Dibatalkan</option>
        </select>
      </div>

      {isLoading ? (
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
          {[1, 2].map((n) => (
            <div key={n} className="h-64 animate-pulse rounded-xl border border-line bg-surface" />
          ))}
        </div>
      ) : goals.length === 0 ? (
        <Card className="flex flex-col items-center justify-center py-14 text-center">
          <div className="mb-3 flex h-12 w-12 items-center justify-center rounded-xl bg-brand-soft text-brand-strong">
            <Target className="h-6 w-6" />
          </div>
          <h2 className="text-base font-semibold text-ink">Belum ada target aktif</h2>
          <p className="mt-1 max-w-sm text-sm text-ink-secondary">
            Buat target jangka pendek atau panjang lalu pecah menjadi milestone agar progres mudah dipantau.
          </p>
          <Button
            className="mt-4"
            onClick={() => {
              setEditingGoal(null)
              setModalOpen(true)
            }}
          >
            <Plus className="h-4 w-4" />
            Buat Target Pertama
          </Button>
        </Card>
      ) : (
        <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
          {goals.map((goal) => {
            const statusMeta = STATUS_META[goal.status] ?? STATUS_META.not_started
            const milestones = goal.milestones ?? []
            const newMsTitle = milestoneInputs[goal.id] ?? ''

            return (
              <Card key={goal.id} className="flex flex-col gap-4 p-5">
                <div className="flex items-start justify-between gap-3">
                  <div className="space-y-1.5">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <Badge variant={goal.goal_type === 'long_term' ? 'brand' : 'default'}>
                        {goal.goal_type === 'long_term' ? 'Jangka Panjang' : 'Jangka Pendek'}
                      </Badge>
                      <Badge variant={statusMeta.variant}>{statusMeta.label}</Badge>
                    </div>
                    <h3 className="text-lg font-semibold text-ink">{goal.title}</h3>
                    {goal.description && (
                      <p className="text-sm text-ink-secondary">{goal.description}</p>
                    )}
                  </div>
                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      onClick={() => {
                        setEditingGoal(goal)
                        setModalOpen(true)
                      }}
                      className="rounded-md p-1.5 text-ink-muted hover:bg-surface-elevated hover:text-ink cursor-pointer"
                      aria-label={`Edit ${goal.title}`}
                    >
                      <Pencil className="h-3.5 w-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => archiveMutation.mutate(goal.id)}
                      className="rounded-md p-1.5 text-ink-muted hover:bg-surface-elevated hover:text-ink cursor-pointer"
                      aria-label={`Arsipkan ${goal.title}`}
                    >
                      <Archive className="h-3.5 w-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => setDeletingGoal(goal)}
                      className="rounded-md p-1.5 text-ink-muted hover:bg-surface-elevated hover:text-danger cursor-pointer"
                      aria-label={`Hapus ${goal.title}`}
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>

                {/* Progress Bar */}
                <div className="space-y-1.5">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-medium text-ink-secondary">Progres Pencapaian</span>
                    <span className="font-semibold text-brand-strong">{goal.progress}%</span>
                  </div>
                  <div className="h-2 w-full overflow-hidden rounded-full bg-surface-elevated">
                    <div
                      className="h-full rounded-full bg-brand transition-all duration-300"
                      style={{ width: `${goal.progress}%` }}
                    />
                  </div>
                  {goal.target_date && (
                    <div className="flex items-center gap-1.5 pt-0.5 text-xs text-ink-muted">
                      <Calendar className="h-3.5 w-3.5" />
                      Target: {goal.target_date}
                    </div>
                  )}
                </div>

                {/* Linked Projects */}
                {goal.projects && goal.projects.length > 0 && (
                  <div className="flex flex-wrap gap-1.5">
                    {goal.projects.map((proj) => (
                      <button
                        key={proj.id}
                        type="button"
                        onClick={() => navigate(`/projects/${proj.id}`)}
                        className="inline-flex items-center gap-1.5 rounded-md border border-line bg-surface-elevated px-2.5 py-1 text-xs font-medium text-ink-secondary hover:border-brand hover:text-ink cursor-pointer"
                      >
                        <FolderKanban className="h-3 w-3 text-brand" />
                        {proj.name}
                      </button>
                    ))}
                  </div>
                )}

                {/* Milestones */}
                <div className="space-y-2 border-t border-line pt-3">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-semibold tracking-wide text-ink-muted uppercase">
                      Milestones ({milestones.filter((m) => m.is_completed).length}/{milestones.length})
                    </span>
                  </div>

                  {milestones.length > 0 && (
                    <ul className="space-y-1.5">
                      {milestones.map((ms) => (
                        <li
                          key={ms.id}
                          className="flex items-center justify-between gap-2 rounded-lg bg-surface-elevated px-2.5 py-1.5 text-sm"
                        >
                          <button
                            type="button"
                            onClick={() => toggleMilestoneMutation.mutate({ goalId: goal.id, milestone: ms })}
                            className="flex min-w-0 flex-1 items-center gap-2 text-left cursor-pointer"
                          >
                            {ms.is_completed ? (
                              <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-600" />
                            ) : (
                              <Circle className="h-4 w-4 shrink-0 text-ink-muted" />
                            )}
                            <span
                              className={`truncate ${
                                ms.is_completed ? 'text-ink-muted line-through' : 'text-ink'
                              }`}
                            >
                              {ms.title}
                            </span>
                          </button>
                          <button
                            type="button"
                            onClick={() =>
                              deleteMilestoneMutation.mutate({ goalId: goal.id, milestoneId: ms.id })
                            }
                            className="rounded p-1 text-ink-muted hover:text-danger cursor-pointer"
                            aria-label={`Hapus milestone ${ms.title}`}
                          >
                            <Trash2 className="h-3 w-3" />
                          </button>
                        </li>
                      ))}
                    </ul>
                  )}

                  <form
                    className="flex gap-2 pt-1"
                    onSubmit={(e) => {
                      e.preventDefault()
                      if (!newMsTitle.trim()) return
                      addMilestoneMutation.mutate({ goalId: goal.id, title: newMsTitle.trim() })
                    }}
                  >
                    <Input
                      value={newMsTitle}
                      onChange={(e) =>
                        setMilestoneInputs((prev) => ({ ...prev, [goal.id]: e.target.value }))
                      }
                      placeholder="Tambah milestone baru..."
                      className="h-8 text-xs"
                    />
                    <Button
                      type="submit"
                      size="sm"
                      variant="secondary"
                      disabled={!newMsTitle.trim() || addMilestoneMutation.isPending}
                    >
                      Tambah
                    </Button>
                  </form>
                </div>
              </Card>
            )
          })}
        </div>
      )}

      <GoalFormModal
        open={modalOpen}
        onClose={() => {
          setModalOpen(false)
          setEditingGoal(null)
        }}
        onSubmit={async (payload) => {
          await saveMutation.mutateAsync(payload)
        }}
        initialData={editingGoal}
        projects={projects}
        submitting={saveMutation.isPending}
      />

      <ConfirmDialog
        open={Boolean(deletingGoal)}
        onClose={() => setDeletingGoal(null)}
        onConfirm={() => deletingGoal && deleteMutation.mutate(deletingGoal.id)}
        title="Hapus Target?"
        description={`Target "${deletingGoal?.title ?? ''}" beserta seluruh milestonenya akan dihapus.`}
        confirmLabel="Hapus"
        isLoading={deleteMutation.isPending}
      />
    </div>
  )
}
