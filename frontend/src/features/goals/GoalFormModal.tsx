import { useEffect, useState, type FormEvent } from 'react'
import { Button } from '@/components/ui/Button'
import { Input } from '@/components/ui/Input'
import { Label } from '@/components/ui/Label'
import { Modal } from '@/components/ui/Modal'
import type { Goal, GoalStatus, GoalType, Project } from '@/types/work'
import type { GoalPayload } from './goalsApi'

interface GoalFormModalProps {
  open: boolean
  onClose: () => void
  onSubmit: (payload: GoalPayload) => Promise<void>
  initialData?: Goal | null
  projects: Project[]
  submitting?: boolean
}

export function GoalFormModal({
  open,
  onClose,
  onSubmit,
  initialData,
  projects,
  submitting = false,
}: GoalFormModalProps) {
  const [title, setTitle] = useState('')
  const [description, setDescription] = useState('')
  const [goalType, setGoalType] = useState<GoalType>('short_term')
  const [startDate, setStartDate] = useState('')
  const [targetDate, setTargetDate] = useState('')
  const [status, setStatus] = useState<GoalStatus>('not_started')
  const [progress, setProgress] = useState(0)
  const [notes, setNotes] = useState('')
  const [selectedProjectIds, setSelectedProjectIds] = useState<number[]>([])

  useEffect(() => {
    if (!open) return
    setTitle(initialData?.title ?? '')
    setDescription(initialData?.description ?? '')
    setGoalType(initialData?.goal_type ?? 'short_term')
    setStartDate(initialData?.start_date ?? '')
    setTargetDate(initialData?.target_date ?? '')
    setStatus(initialData?.status ?? 'not_started')
    setProgress(initialData?.progress ?? 0)
    setNotes(initialData?.notes ?? '')
    setSelectedProjectIds(initialData?.projects?.map((p) => p.id) ?? [])
  }, [open, initialData])

  function toggleProject(projectId: number) {
    setSelectedProjectIds((prev) =>
      prev.includes(projectId) ? prev.filter((id) => id !== projectId) : [...prev, projectId]
    )
  }

  async function handleSubmit(e: FormEvent) {
    e.preventDefault()
    if (!title.trim()) return

    await onSubmit({
      title: title.trim(),
      description: description.trim() || null,
      goal_type: goalType,
      start_date: startDate || null,
      target_date: targetDate || null,
      status,
      progress,
      notes: notes.trim() || null,
      project_ids: selectedProjectIds,
    })
  }

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={initialData ? 'Edit Target' : 'Buat Target Baru'}
      description="Tetapkan target jangka pendek atau panjang, hubungkan proyek, dan pantau progresnya."
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        <div className="space-y-1.5">
          <Label htmlFor="goal-title">Judul Target *</Label>
          <Input
            id="goal-title"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="Contoh: Luncurkan portofolio pribadi v2"
            required
          />
        </div>

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <div className="space-y-1.5">
            <Label htmlFor="goal-type">Tipe Target</Label>
            <select
              id="goal-type"
              value={goalType}
              onChange={(e) => setGoalType(e.target.value as GoalType)}
              className="h-10 w-full rounded-lg border border-line bg-surface px-3 text-sm text-ink focus:border-brand focus:outline-none"
            >
              <option value="short_term">Jangka Pendek (Short-Term)</option>
              <option value="long_term">Jangka Panjang (Long-Term)</option>
            </select>
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="goal-status">Status</Label>
            <select
              id="goal-status"
              value={status}
              onChange={(e) => setStatus(e.target.value as GoalStatus)}
              className="h-10 w-full rounded-lg border border-line bg-surface px-3 text-sm text-ink focus:border-brand focus:outline-none"
            >
              <option value="not_started">Belum Dimulai</option>
              <option value="in_progress">Sedang Berjalan</option>
              <option value="completed">Selesai</option>
              <option value="on_hold">Ditunda</option>
              <option value="cancelled">Dibatalkan</option>
            </select>
          </div>
        </div>

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <div className="space-y-1.5">
            <Label htmlFor="goal-start">Tanggal Mulai</Label>
            <Input
              id="goal-start"
              type="date"
              value={startDate}
              onChange={(e) => setStartDate(e.target.value)}
            />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="goal-target">Tanggal Target</Label>
            <Input
              id="goal-target"
              type="date"
              value={targetDate}
              onChange={(e) => setTargetDate(e.target.value)}
            />
          </div>
        </div>

        <div className="space-y-1.5">
          <div className="flex items-center justify-between">
            <Label htmlFor="goal-progress">Progres Manual</Label>
            <span className="text-xs font-semibold text-brand-strong">{progress}%</span>
          </div>
          <input
            id="goal-progress"
            type="range"
            min={0}
            max={100}
            value={progress}
            onChange={(e) => setProgress(Number(e.target.value))}
            className="w-full accent-brand"
          />
          <p className="text-[11px] text-ink-muted">
            Jika target memiliki milestone, progres otomatis dihitung dari milestone yang selesai.
          </p>
        </div>

        <div className="space-y-1.5">
          <Label htmlFor="goal-desc">Deskripsi</Label>
          <textarea
            id="goal-desc"
            rows={2}
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder="Apa definisi sukses dari target ini?"
            className="w-full rounded-lg border border-line bg-surface px-3 py-2 text-sm text-ink placeholder:text-ink-muted focus:border-brand focus:outline-none"
          />
        </div>

        {projects.length > 0 && (
          <div className="space-y-1.5">
            <Label>Hubungkan dengan Proyek</Label>
            <div className="flex max-h-28 flex-wrap gap-1.5 overflow-y-auto rounded-lg border border-line bg-surface-elevated p-2.5">
              {projects.map((project) => {
                const active = selectedProjectIds.includes(project.id)
                return (
                  <button
                    key={project.id}
                    type="button"
                    onClick={() => toggleProject(project.id)}
                    className={`rounded-md px-2.5 py-1 text-xs font-medium transition-colors cursor-pointer ${
                      active
                        ? 'bg-brand text-white'
                        : 'border border-line bg-surface text-ink-secondary hover:text-ink'
                    }`}
                  >
                    {project.name}
                  </button>
                )
              })}
            </div>
          </div>
        )}

        <div className="space-y-1.5">
          <Label htmlFor="goal-notes">Catatan</Label>
          <textarea
            id="goal-notes"
            rows={2}
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            placeholder="Catatan refleksi atau strategi pencapaian..."
            className="w-full rounded-lg border border-line bg-surface px-3 py-2 text-sm text-ink placeholder:text-ink-muted focus:border-brand focus:outline-none"
          />
        </div>

        <div className="flex justify-end gap-2 pt-2">
          <Button type="button" variant="secondary" onClick={onClose}>
            Batal
          </Button>
          <Button type="submit" disabled={submitting || !title.trim()}>
            {submitting ? 'Menyimpan...' : initialData ? 'Simpan Perubahan' : 'Buat Target'}
          </Button>
        </div>
      </form>
    </Modal>
  )
}
