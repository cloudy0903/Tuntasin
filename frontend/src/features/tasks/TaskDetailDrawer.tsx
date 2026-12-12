import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import {
  Archive,
  CheckCircle2,
  Circle,
  Copy,
  Download,
  Edit2,
  Paperclip,
  Plus,
  RotateCcw,
  Trash2,
  X,
} from 'lucide-react'
import { useEffect, useState, type ChangeEvent, type FormEvent } from 'react'
import { toast } from 'sonner'
import { Badge } from '@/components/ui/Badge'
import { Button } from '@/components/ui/Button'
import { ConfirmDialog } from '@/components/ui/ConfirmDialog'
import { Input } from '@/components/ui/Input'
import { ApiError } from '@/lib/api'
import type { Task } from '@/types/work'
import {
  archiveTask,
  completeTask,
  createSubtask,
  deleteAttachment,
  deleteSubtask,
  deleteTask,
  duplicateTask,
  fetchTask,
  reopenTask,
  updateSubtask,
  uploadAttachment,
} from './tasksApi'

interface TaskDetailDrawerProps {
  taskId: number | null
  onClose: () => void
  onEdit: (task: Task) => void
}

export function TaskDetailDrawer({ taskId, onClose, onEdit }: TaskDetailDrawerProps) {
  const queryClient = useQueryClient()
  const [newSubtask, setNewSubtask] = useState('')
  const [confirmDelete, setConfirmDelete] = useState(false)

  useEffect(() => {
    if (taskId === null) return
    function handleKeyDown(e: KeyboardEvent) {
      if (e.key === 'Escape' && !confirmDelete) {
        onClose()
      }
    }
    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [taskId, confirmDelete, onClose])

  const { data: task, isLoading } = useQuery({
    queryKey: ['task', taskId],
    queryFn: () => fetchTask(taskId!),
    enabled: taskId !== null,
  })

  function invalidateAll() {
    queryClient.invalidateQueries({ queryKey: ['task', taskId] })
    queryClient.invalidateQueries({ queryKey: ['tasks'] })
    queryClient.invalidateQueries({ queryKey: ['projects'] })
    queryClient.invalidateQueries({ queryKey: ['dashboard'] })
    queryClient.invalidateQueries({ queryKey: ['calendar'] })
  }

  const addSubtaskMut = useMutation({
    mutationFn: (title: string) => createSubtask(taskId!, title),
    onSuccess: () => {
      setNewSubtask('')
      invalidateAll()
    },
    onError: (err) => toast.error(err instanceof ApiError ? err.message : 'Gagal tambah subtask.'),
  })

  const deleteMut = useMutation({
    mutationFn: () => deleteTask(taskId!),
    onSuccess: () => {
      toast.success('Tugas berhasil dihapus.')
      setConfirmDelete(false)
      invalidateAll()
      onClose()
    },
  })

  if (taskId === null) return null

  const subtasks = task?.subtasks ?? []
  const completedSub = subtasks.filter((s) => s.is_completed).length
  const subPercent = subtasks.length > 0 ? Math.round((completedSub / subtasks.length) * 100) : 0

  async function handleFileUpload(e: ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0]
    if (!file || !taskId) return
    try {
      await uploadAttachment('task', taskId, file)
      toast.success('Lampiran diunggah.')
      invalidateAll()
    } catch (err) {
      toast.error(err instanceof ApiError ? err.message : 'Gagal mengunggah file.')
    } finally {
      e.target.value = ''
    }
  }

  function handleSubtaskSubmit(e: FormEvent) {
    e.preventDefault()
    if (!newSubtask.trim()) return
    addSubtaskMut.mutate(newSubtask.trim())
  }

  return (
    <div className="fixed inset-0 z-50 flex justify-end bg-black/35 backdrop-blur-[1px]">
      <div className="fixed inset-0" onClick={onClose} aria-hidden="true" />
      <aside className="relative z-10 flex h-full w-full max-w-lg flex-col border-l border-line bg-surface shadow-2xl">
        <div className="flex items-center justify-between border-b border-line px-5 py-4">
          <h2 className="text-base font-semibold text-ink">Detail Tugas</h2>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1.5 text-ink-muted hover:bg-surface-elevated hover:text-ink cursor-pointer"
            aria-label="Tutup detail"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {isLoading || !task ? (
          <div className="p-6 text-sm text-ink-muted">Memuat detail tugas...</div>
        ) : (
          <div className="flex-1 space-y-6 overflow-y-auto p-5">
            <div className="space-y-2">
              <div className="flex flex-wrap items-center gap-2">
                <Badge variant={task.is_overdue ? 'danger' : task.status === 'completed' ? 'success' : 'brand'}>
                  {task.is_overdue ? 'Overdue' : task.status.replace('_', ' ')}
                </Badge>
                <Badge>{task.priority}</Badge>
                {task.category && (
                  <Badge>
                    <span
                      className="h-2 w-2 rounded-full"
                      style={{ backgroundColor: task.category.color }}
                    />
                    {task.category.name}
                  </Badge>
                )}
              </div>

              <h3 className="text-lg font-bold tracking-tight text-ink">{task.title}</h3>
              {task.description && (
                <p className="text-sm leading-relaxed text-ink-secondary">{task.description}</p>
              )}
              {task.due_date && (
                <p className="text-xs text-ink-muted tabular-nums">
                  Deadline: {new Date(task.due_date).toLocaleString('id-ID')}
                </p>
              )}
            </div>

            <div className="flex flex-wrap gap-2">
              {task.status === 'completed' ? (
                <Button
                  size="sm"
                  variant="secondary"
                  onClick={async () => {
                    await reopenTask(task.id)
                    toast.success('Tugas dibuka kembali.')
                    invalidateAll()
                  }}
                >
                  <RotateCcw className="h-3.5 w-3.5" />
                  Buka Kembali
                </Button>
              ) : (
                <Button
                  size="sm"
                  onClick={async () => {
                    await completeTask(task.id)
                    toast.success('Tugas selesai.')
                    invalidateAll()
                  }}
                >
                  <CheckCircle2 className="h-3.5 w-3.5" />
                  Tandai Selesai
                </Button>
              )}
              <Button size="sm" variant="secondary" onClick={() => onEdit(task)}>
                <Edit2 className="h-3.5 w-3.5" />
                Edit
              </Button>
              <Button
                size="sm"
                variant="secondary"
                onClick={async () => {
                  await duplicateTask(task.id)
                  toast.success('Tugas diduplikasi.')
                  invalidateAll()
                }}
              >
                <Copy className="h-3.5 w-3.5" />
                Duplikasi
              </Button>
              <Button
                size="sm"
                variant="secondary"
                onClick={async () => {
                  await archiveTask(task.id)
                  toast.success('Tugas diarsipkan.')
                  invalidateAll()
                  onClose()
                }}
              >
                <Archive className="h-3.5 w-3.5" />
                Arsip
              </Button>
              <Button size="sm" variant="ghost" onClick={() => setConfirmDelete(true)} className="text-danger">
                <Trash2 className="h-3.5 w-3.5" />
                Hapus
              </Button>
            </div>

            {/* Subtasks */}
            <div className="space-y-3 border-t border-line pt-4">
              <div className="flex items-center justify-between">
                <h4 className="text-sm font-semibold text-ink">
                  Subtasks ({completedSub}/{subtasks.length})
                </h4>
                <span className="text-xs font-medium text-ink-muted tabular-nums">{subPercent}%</span>
              </div>

              {subtasks.length > 0 && (
                <div className="h-1.5 w-full overflow-hidden rounded-full bg-surface-elevated">
                  <div
                    className="h-full rounded-full bg-brand transition-all"
                    style={{ width: `${subPercent}%` }}
                  />
                </div>
              )}

              <div className="space-y-1.5">
                {subtasks.map((sub) => (
                  <div
                    key={sub.id}
                    className="flex items-center justify-between gap-2 rounded-lg border border-line px-3 py-2"
                  >
                    <button
                      type="button"
                      onClick={async () => {
                        await updateSubtask(task.id, sub.id, { is_completed: !sub.is_completed })
                        invalidateAll()
                      }}
                      className="flex min-w-0 flex-1 items-center gap-2 text-left text-sm cursor-pointer"
                    >
                      {sub.is_completed ? (
                        <CheckCircle2 className="h-4 w-4 shrink-0 text-success" />
                      ) : (
                        <Circle className="h-4 w-4 shrink-0 text-ink-muted" />
                      )}
                      <span className={sub.is_completed ? 'line-through text-ink-muted' : 'text-ink'}>
                        {sub.title}
                      </span>
                    </button>
                    <button
                      type="button"
                      onClick={async () => {
                        await deleteSubtask(task.id, sub.id)
                        invalidateAll()
                      }}
                      className="rounded p-1 text-ink-muted hover:text-danger cursor-pointer"
                      aria-label={`Hapus subtask ${sub.title}`}
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                ))}
              </div>

              <form onSubmit={handleSubtaskSubmit} className="flex gap-2">
                <Input
                  placeholder="Tambah langkah subtask..."
                  value={newSubtask}
                  onChange={(e) => setNewSubtask(e.target.value)}
                />
                <Button type="submit" size="sm" isLoading={addSubtaskMut.isPending}>
                  <Plus className="h-4 w-4" />
                </Button>
              </form>
            </div>

            {/* Attachments */}
            <div className="space-y-3 border-t border-line pt-4">
              <div className="flex items-center justify-between">
                <h4 className="flex items-center gap-1.5 text-sm font-semibold text-ink">
                  <Paperclip className="h-4 w-4 text-brand" />
                  Lampiran ({task.attachments?.length ?? 0})
                </h4>
                <label className="inline-flex cursor-pointer items-center gap-1 rounded-lg border border-line px-2.5 py-1.5 text-xs font-medium text-ink hover:bg-surface-elevated">
                  <Plus className="h-3.5 w-3.5" />
                  Unggah File
                  <input type="file" className="hidden" onChange={handleFileUpload} />
                </label>
              </div>

              {(task.attachments ?? []).length === 0 ? (
                <p className="text-xs text-ink-muted">Belum ada lampiran.</p>
              ) : (
                <div className="space-y-1.5">
                  {(task.attachments ?? []).map((att) => (
                    <div
                      key={att.id}
                      className="flex items-center justify-between gap-2 rounded-lg border border-line px-3 py-2 text-xs"
                    >
                      <span className="truncate font-medium text-ink">{att.file_name}</span>
                      <div className="flex items-center gap-1">
                        <a
                          href={`/api/attachments/${att.id}/download`}
                          className="rounded p-1 text-ink-muted hover:text-brand"
                          aria-label={`Unduh ${att.file_name}`}
                        >
                          <Download className="h-3.5 w-3.5" />
                        </a>
                        <button
                          type="button"
                          onClick={async () => {
                            await deleteAttachment(att.id)
                            toast.success('Lampiran dihapus.')
                            invalidateAll()
                          }}
                          className="rounded p-1 text-ink-muted hover:text-danger cursor-pointer"
                          aria-label={`Hapus ${att.file_name}`}
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        )}

        <ConfirmDialog
          open={confirmDelete}
          onClose={() => setConfirmDelete(false)}
          onConfirm={() => deleteMut.mutate()}
          title="Hapus Tugas"
          description={`Yakin ingin menghapus "${task?.title ?? ''}"?`}
          isLoading={deleteMut.isPending}
        />
      </aside>
    </div>
  )
}
