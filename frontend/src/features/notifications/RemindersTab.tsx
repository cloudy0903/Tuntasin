import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { AlarmClock, BellOff, BellRing, Plus, Trash2 } from 'lucide-react'
import { useState, type FormEvent } from 'react'
import { toast } from 'sonner'
import { Badge } from '@/components/ui/Badge'
import { Button } from '@/components/ui/Button'
import { Card } from '@/components/ui/Card'
import { Input } from '@/components/ui/Input'
import { Label } from '@/components/ui/Label'
import { fetchProjects } from '@/features/projects/projectsApi'
import {
  createReminder,
  deleteReminder,
  fetchReminders,
  updateReminder,
} from '@/features/reminders/remindersApi'
import { fetchTasks } from '@/features/tasks/tasksApi'
import type { ReminderStatus, ReminderType } from '@/types/work'

const STATUS_BADGE: Record<ReminderStatus, { label: string; variant: 'default' | 'brand' | 'success' | 'warning' | 'danger' }> = {
  pending: { label: 'Terjadwal', variant: 'brand' },
  processing: { label: 'Diproses', variant: 'warning' },
  sent: { label: 'Terkirim', variant: 'success' },
  cancelled: { label: 'Nonaktif', variant: 'default' },
  failed: { label: 'Gagal', variant: 'danger' },
}

export function RemindersTab() {
  const queryClient = useQueryClient()
  const [entityType, setEntityType] = useState<'task' | 'project'>('task')
  const [entityId, setEntityId] = useState('')
  const [reminderType, setReminderType] = useState<ReminderType>('task')
  const [remindAt, setRemindAt] = useState('')
  const [title, setTitle] = useState('')

  const { data: reminders = [], isLoading } = useQuery({
    queryKey: ['reminders'],
    queryFn: () => fetchReminders(),
  })

  const { data: tasksRes } = useQuery({
    queryKey: ['tasks', 'reminder-select'],
    queryFn: () => fetchTasks({ view: 'all' }),
  })

  const { data: projects = [] } = useQuery({
    queryKey: ['projects', 'reminder-select'],
    queryFn: () => fetchProjects(),
  })

  const tasks = tasksRes?.data ?? []

  const createMutation = useMutation({
    mutationFn: () =>
      createReminder({
        entity_type: entityType,
        entity_id: Number(entityId),
        reminder_type: reminderType,
        remind_at: remindAt,
        title: title.trim() || null,
      }),
    onSuccess: () => {
      toast.success('Pengingat berhasil dijadwalkan.')
      setEntityId('')
      setRemindAt('')
      setTitle('')
      queryClient.invalidateQueries({ queryKey: ['reminders'] })
      queryClient.invalidateQueries({ queryKey: ['calendar'] })
    },
    onError: (err: Error) => toast.error(err.message),
  })

  const toggleMutation = useMutation({
    mutationFn: ({ id, isActive }: { id: number; isActive: boolean }) =>
      updateReminder(id, { is_active: isActive }),
    onSuccess: () => {
      toast.success('Status pengingat diperbarui.')
      queryClient.invalidateQueries({ queryKey: ['reminders'] })
    },
    onError: (err: Error) => toast.error(err.message),
  })

  const deleteMutation = useMutation({
    mutationFn: (id: number) => deleteReminder(id),
    onSuccess: () => {
      toast.success('Pengingat dihapus.')
      queryClient.invalidateQueries({ queryKey: ['reminders'] })
      queryClient.invalidateQueries({ queryKey: ['calendar'] })
    },
    onError: (err: Error) => toast.error(err.message),
  })

  function handleSubmit(e: FormEvent) {
    e.preventDefault()
    if (!entityId || !remindAt) return
    createMutation.mutate()
  }

  return (
    <div className="space-y-5">
      <Card className="p-5">
        <h2 className="text-base font-semibold text-ink">Buat Pengingat Terjadwal</h2>
        <p className="mt-0.5 text-xs text-ink-secondary">
          Scheduler & Queue akan memproses pengingat tepat waktu dan mengirimkannya ke Notification Center.
        </p>

        <form onSubmit={handleSubmit} className="mt-4 grid grid-cols-1 gap-3 md:grid-cols-2 lg:grid-cols-5">
          <div className="space-y-1">
            <Label htmlFor="rem-entity-type">Entitas</Label>
            <select
              id="rem-entity-type"
              value={entityType}
              onChange={(e) => {
                const next = e.target.value as 'task' | 'project'
                setEntityType(next)
                setEntityId('')
                setReminderType(next === 'project' ? 'project' : 'task')
              }}
              className="h-10 w-full rounded-lg border border-line bg-surface px-3 text-sm text-ink focus:border-brand focus:outline-none"
            >
              <option value="task">Tugas (Task)</option>
              <option value="project">Proyek (Project)</option>
            </select>
          </div>

          <div className="space-y-1">
            <Label htmlFor="rem-entity-id">Pilih Item *</Label>
            <select
              id="rem-entity-id"
              value={entityId}
              onChange={(e) => setEntityId(e.target.value)}
              required
              className="h-10 w-full rounded-lg border border-line bg-surface px-3 text-sm text-ink focus:border-brand focus:outline-none"
            >
              <option value="">-- Pilih --</option>
              {entityType === 'task'
                ? tasks.map((t) => (
                    <option key={t.id} value={t.id}>
                      {t.title}
                    </option>
                  ))
                : projects.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.name}
                    </option>
                  ))}
            </select>
          </div>

          <div className="space-y-1">
            <Label htmlFor="rem-time">Waktu Pengingat *</Label>
            <Input
              id="rem-time"
              type="datetime-local"
              value={remindAt}
              onChange={(e) => setRemindAt(e.target.value)}
              required
            />
          </div>

          <div className="space-y-1">
            <Label htmlFor="rem-title">Catatan Singkat (Opsional)</Label>
            <Input
              id="rem-title"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="Contoh: Follow up klien"
            />
          </div>

          <div className="flex items-end">
            <Button
              type="submit"
              className="w-full"
              disabled={!entityId || !remindAt || createMutation.isPending}
            >
              <Plus className="h-4 w-4" />
              Jadwalkan
            </Button>
          </div>
        </form>
      </Card>

      {isLoading ? (
        <div className="space-y-2">
          {[1, 2].map((n) => (
            <div key={n} className="h-16 animate-pulse rounded-xl border border-line bg-surface" />
          ))}
        </div>
      ) : reminders.length === 0 ? (
        <Card className="flex flex-col items-center justify-center py-12 text-center">
          <AlarmClock className="mb-2 h-8 w-8 text-ink-muted" />
          <p className="text-sm font-medium text-ink">Belum ada pengingat terjadwal</p>
          <p className="mt-1 text-xs text-ink-secondary">
            Tambahkan pengingat di atas agar tidak melewatkan tugas atau deadline penting.
          </p>
        </Card>
      ) : (
        <div className="space-y-2.5">
          {reminders.map((rem) => {
            const badge = STATUS_BADGE[rem.status] ?? STATUS_BADGE.pending
            return (
              <Card key={rem.id} className="flex flex-wrap items-center justify-between gap-3 p-4">
                <div className="min-w-0 space-y-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <Badge variant={badge.variant}>{badge.label}</Badge>
                    <span className="text-xs font-medium text-ink-muted uppercase">
                      {rem.reminder_type}
                    </span>
                  </div>
                  <p className="text-sm font-semibold text-ink">
                    {rem.title || rem.entity_label || 'Pengingat'}
                  </p>
                  <p className="text-xs text-ink-secondary">
                    Jadwal: {new Date(rem.remind_at).toLocaleString('id-ID')}
                  </p>
                </div>

                <div className="flex items-center gap-1.5">
                  {rem.status !== 'sent' && (
                    <Button
                      size="sm"
                      variant="secondary"
                      onClick={() => toggleMutation.mutate({ id: rem.id, isActive: !rem.is_active })}
                    >
                      {rem.is_active ? (
                        <>
                          <BellOff className="h-3.5 w-3.5" />
                          Nonaktifkan
                        </>
                      ) : (
                        <>
                          <BellRing className="h-3.5 w-3.5" />
                          Aktifkan
                        </>
                      )}
                    </Button>
                  )}
                  <Button
                    size="icon"
                    variant="ghost"
                    onClick={() => deleteMutation.mutate(rem.id)}
                    aria-label="Hapus pengingat"
                  >
                    <Trash2 className="h-4 w-4 text-ink-muted hover:text-danger" />
                  </Button>
                </div>
              </Card>
            )
          })}
        </div>
      )}
    </div>
  )
}
