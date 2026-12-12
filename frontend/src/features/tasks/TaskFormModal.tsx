import { useMutation, useQueryClient } from '@tanstack/react-query'
import { useEffect, useState, type FormEvent } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/Button'
import { Input } from '@/components/ui/Input'
import { Label } from '@/components/ui/Label'
import { Modal } from '@/components/ui/Modal'
import { ApiError } from '@/lib/api'
import type { Category, Priority, Project, Task, TaskStatus } from '@/types/work'
import { createTask, updateTask } from './tasksApi'

interface TaskFormModalProps {
  open: boolean
  onClose: () => void
  task?: Task | null
  categories: Category[]
  projects: Project[]
  defaultProjectId?: number | null
  defaultDueDate?: string
}

function toDatetimeLocal(iso: string | null | undefined): string {
  if (!iso) return ''
  const date = new Date(iso)
  if (Number.isNaN(date.getTime())) return ''
  const pad = (n: number) => String(n).padStart(2, '0')
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}T${pad(date.getHours())}:${pad(date.getMinutes())}`
}

export function TaskFormModal({
  open,
  onClose,
  task,
  categories,
  projects,
  defaultProjectId,
  defaultDueDate,
}: TaskFormModalProps) {
  const queryClient = useQueryClient()

  const [title, setTitle] = useState('')
  const [description, setDescription] = useState('')
  const [categoryId, setCategoryId] = useState('')
  const [projectId, setProjectId] = useState('')
  const [priority, setPriority] = useState<Priority>('medium')
  const [status, setStatus] = useState<TaskStatus>('not_started')
  const [dueDate, setDueDate] = useState('')
  const [estimatedDuration, setEstimatedDuration] = useState('')
  const [notes, setNotes] = useState('')

  useEffect(() => {
    if (!open) return
    setTitle(task?.title ?? '')
    setDescription(task?.description ?? '')
    setCategoryId(task?.category_id ? String(task.category_id) : '')
    setProjectId(
      task?.project_id
        ? String(task.project_id)
        : defaultProjectId
          ? String(defaultProjectId)
          : ''
    )
    setPriority(task?.priority ?? 'medium')
    setStatus(task?.status ?? 'not_started')
    setDueDate(task ? toDatetimeLocal(task.due_date) : defaultDueDate ?? '')
    setEstimatedDuration(task?.estimated_duration ? String(task.estimated_duration) : '')
    setNotes(task?.notes ?? '')
  }, [open, task, defaultProjectId, defaultDueDate])

  const mutation = useMutation({
    mutationFn: () => {
      const payload = {
        title: title.trim(),
        description: description.trim() || null,
        category_id: categoryId ? Number(categoryId) : null,
        project_id: projectId ? Number(projectId) : null,
        priority,
        status,
        due_date: dueDate ? new Date(dueDate).toISOString() : null,
        estimated_duration: estimatedDuration ? Number(estimatedDuration) : null,
        notes: notes.trim() || null,
      }
      return task ? updateTask(task.id, payload) : createTask(payload)
    },
    onSuccess: () => {
      toast.success(task ? 'Tugas berhasil diperbarui.' : 'Tugas berhasil dibuat.')
      queryClient.invalidateQueries({ queryKey: ['tasks'] })
      queryClient.invalidateQueries({ queryKey: ['projects'] })
      queryClient.invalidateQueries({ queryKey: ['dashboard'] })
      queryClient.invalidateQueries({ queryKey: ['calendar'] })
      onClose()
    },
    onError: (err) => {
      toast.error(err instanceof ApiError ? err.message : 'Gagal menyimpan tugas.')
    },
  })

  function handleSubmit(e: FormEvent) {
    e.preventDefault()
    if (!title.trim()) {
      toast.error('Judul tugas wajib diisi.')
      return
    }
    mutation.mutate()
  }

  const selectClass =
    'flex h-10 w-full rounded-lg border border-line bg-surface px-3 text-sm text-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand/30 focus-visible:border-brand'

  return (
    <Modal open={open} onClose={onClose} title={task ? 'Edit Tugas' : 'Tugas Baru'} size="lg">
      <form onSubmit={handleSubmit} className="space-y-4">
        <div className="space-y-1.5">
          <Label htmlFor="task-title">Judul Tugas *</Label>
          <Input
            id="task-title"
            placeholder="Apa yang perlu dituntaskan?"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            required
          />
        </div>

        <div className="space-y-1.5">
          <Label htmlFor="task-desc">Deskripsi</Label>
          <textarea
            id="task-desc"
            rows={2}
            placeholder="Detail singkat pekerjaan..."
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            className="w-full rounded-lg border border-line bg-surface px-3.5 py-2 text-sm text-ink placeholder:text-ink-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand/30"
          />
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <div className="space-y-1.5">
            <Label htmlFor="task-category">Kategori</Label>
            <select
              id="task-category"
              className={selectClass}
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
            <Label htmlFor="task-project">Proyek</Label>
            <select
              id="task-project"
              className={selectClass}
              value={projectId}
              onChange={(e) => setProjectId(e.target.value)}
            >
              <option value="">Tanpa proyek (Inbox)</option>
              {projects.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.name}
                </option>
              ))}
            </select>
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="task-priority">Prioritas</Label>
            <select
              id="task-priority"
              className={selectClass}
              value={priority}
              onChange={(e) => setPriority(e.target.value as Priority)}
            >
              <option value="low">Low</option>
              <option value="medium">Medium</option>
              <option value="high">High</option>
              <option value="urgent">Urgent</option>
            </select>
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="task-status">Status</Label>
            <select
              id="task-status"
              className={selectClass}
              value={status}
              onChange={(e) => setStatus(e.target.value as TaskStatus)}
            >
              <option value="not_started">Not Started</option>
              <option value="in_progress">In Progress</option>
              <option value="waiting">Waiting</option>
              <option value="completed">Completed</option>
            </select>
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="task-due">Deadline</Label>
            <Input
              id="task-due"
              type="datetime-local"
              value={dueDate}
              onChange={(e) => setDueDate(e.target.value)}
            />
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="task-est">Estimasi Durasi (menit)</Label>
            <Input
              id="task-est"
              type="number"
              min={1}
              placeholder="Contoh: 45"
              value={estimatedDuration}
              onChange={(e) => setEstimatedDuration(e.target.value)}
            />
          </div>
        </div>

        <div className="space-y-1.5">
          <Label htmlFor="task-notes">Catatan</Label>
          <textarea
            id="task-notes"
            rows={2}
            placeholder="Catatan tambahan..."
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            className="w-full rounded-lg border border-line bg-surface px-3.5 py-2 text-sm text-ink placeholder:text-ink-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand/30"
          />
        </div>

        <div className="flex justify-end gap-2 pt-2">
          <Button type="button" variant="secondary" onClick={onClose}>
            Batal
          </Button>
          <Button type="submit" isLoading={mutation.isPending}>
            {task ? 'Simpan Perubahan' : 'Simpan Tugas'}
          </Button>
        </div>
      </form>
    </Modal>
  )
}
