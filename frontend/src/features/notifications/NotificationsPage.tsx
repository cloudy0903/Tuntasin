import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import {
  AlarmClock,
  AlertTriangle,
  Bell,
  Check,
  CheckCheck,
  Clock,
  ExternalLink,
  Flag,
  Info,
  Trash2,
} from 'lucide-react'
import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { toast } from 'sonner'
import { Badge } from '@/components/ui/Badge'
import { Button } from '@/components/ui/Button'
import { Card } from '@/components/ui/Card'
import type { NotificationType } from '@/types/work'
import { resolveNotificationTarget } from './NotificationBell'
import {
  deleteNotification,
  fetchNotifications,
  markAllNotificationsRead,
  markNotificationRead,
} from './notificationsApi'
import { RemindersTab } from './RemindersTab'

const TYPE_META: Record<
  NotificationType,
  { label: string; variant: 'brand' | 'warning' | 'danger' | 'success' | 'default'; icon: typeof Bell }
> = {
  reminder: { label: 'Reminder', variant: 'brand', icon: AlarmClock },
  upcoming_deadline: { label: 'Deadline Mendekat', variant: 'warning', icon: Clock },
  overdue_task: { label: 'Overdue', variant: 'danger', icon: AlertTriangle },
  project_milestone: { label: 'Milestone', variant: 'success', icon: Flag },
  system: { label: 'Sistem', variant: 'default', icon: Info },
}

export function NotificationsPage() {
  const queryClient = useQueryClient()
  const navigate = useNavigate()

  const [activeTab, setActiveTab] = useState<'notifications' | 'reminders'>('notifications')
  const [typeFilter, setTypeFilter] = useState('all')
  const [unreadOnly, setUnreadOnly] = useState(false)
  const [browserPermission, setBrowserPermission] = useState<NotificationPermission | 'unsupported'>(() =>
    typeof window !== 'undefined' && 'Notification' in window ? window.Notification.permission : 'unsupported'
  )

  async function handleRequestBrowserPermission() {
    if (typeof window === 'undefined' || !('Notification' in window)) {
      toast.info('Browser ini tidak mendukung notifikasi desktop. Notifikasi in-app tetap aktif.')
      return
    }
    try {
      const result = await window.Notification.requestPermission()
      setBrowserPermission(result)
      if (result === 'granted') {
        toast.success('Izin notifikasi browser berhasil diaktifkan.')
      } else if (result === 'denied') {
        toast.info('Izin notifikasi browser ditolak. Pengingat tetap tampil di Pusat Notifikasi in-app.')
      }
    } catch {
      toast.error('Gagal meminta izin notifikasi browser.')
    }
  }

  const { data, isLoading } = useQuery({
    queryKey: ['notifications', 'list', typeFilter, unreadOnly],
    queryFn: () => fetchNotifications({ type: typeFilter, unread_only: unreadOnly }),
    enabled: activeTab === 'notifications',
  })

  const notifications = data?.notifications ?? []
  const unreadCount = data?.unread_count ?? 0

  const invalidate = () => {
    queryClient.invalidateQueries({ queryKey: ['notifications'] })
  }

  const readMutation = useMutation({
    mutationFn: (id: number) => markNotificationRead(id),
    onSuccess: () => invalidate(),
    onError: (err: Error) => toast.error(err.message),
  })

  const readAllMutation = useMutation({
    mutationFn: markAllNotificationsRead,
    onSuccess: () => {
      toast.success('Semua notifikasi ditandai sudah dibaca.')
      invalidate()
    },
    onError: (err: Error) => toast.error(err.message),
  })

  const deleteMutation = useMutation({
    mutationFn: (id: number) => deleteNotification(id),
    onSuccess: () => {
      toast.success('Notifikasi dihapus.')
      invalidate()
    },
    onError: (err: Error) => toast.error(err.message),
  })

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-ink">Notifications & Reminders</h1>
          <p className="text-sm text-ink-secondary">
            Pantau pemberitahuan pengingat, deadline, tugas overdue, serta kelola jadwal pengingat Anda.
          </p>
        </div>

        {activeTab === 'notifications' && unreadCount > 0 && (
          <Button
            variant="secondary"
            onClick={() => readAllMutation.mutate()}
            disabled={readAllMutation.isPending}
          >
            <CheckCheck className="h-4 w-4" />
            Tandai Semua Dibaca ({unreadCount})
          </Button>
        )}
      </div>

      {/* Browser notification permission banner */}
      {browserPermission !== 'unsupported' && browserPermission !== 'granted' && (
        <Card className="flex flex-wrap items-center justify-between gap-3 border-line bg-surface-elevated/60 px-4 py-3">
          <div className="flex items-start gap-2.5 text-xs">
            <Bell className="mt-0.5 h-4 w-4 shrink-0 text-brand" aria-hidden="true" />
            <div>
              <p className="font-semibold text-ink">
                {browserPermission === 'denied'
                  ? 'Izin notifikasi browser diblokir'
                  : 'Aktifkan notifikasi browser (opsional)'}
              </p>
              <p className="mt-0.5 text-ink-secondary">
                {browserPermission === 'denied'
                  ? 'Anda menolak izin notifikasi pada browser ini. Pengingat dan deadline tetap berjalan normal di Pusat Notifikasi in-app.'
                  : 'Izinkan notifikasi browser agar pengingat juga tampil saat tab Tuntasin tidak sedang fokus.'}
              </p>
            </div>
          </div>
          {browserPermission === 'default' && (
            <Button size="sm" variant="secondary" onClick={handleRequestBrowserPermission}>
              Aktifkan Notifikasi Browser
            </Button>
          )}
        </Card>
      )}

      {/* Main tabs */}
      <div className="flex gap-2 border-b border-line">
        <button
          type="button"
          onClick={() => setActiveTab('notifications')}
          className={`inline-flex items-center gap-2 border-b-2 px-4 py-2.5 text-sm font-semibold transition-colors cursor-pointer ${
            activeTab === 'notifications'
              ? 'border-brand text-brand-strong'
              : 'border-transparent text-ink-secondary hover:text-ink'
          }`}
        >
          <Bell className="h-4 w-4" />
          Pusat Notifikasi
          {unreadCount > 0 && (
            <span className="rounded-full bg-brand-soft px-2 py-0.5 text-xs text-brand-strong">
              {unreadCount}
            </span>
          )}
        </button>

        <button
          type="button"
          onClick={() => setActiveTab('reminders')}
          className={`inline-flex items-center gap-2 border-b-2 px-4 py-2.5 text-sm font-semibold transition-colors cursor-pointer ${
            activeTab === 'reminders'
              ? 'border-brand text-brand-strong'
              : 'border-transparent text-ink-secondary hover:text-ink'
          }`}
        >
          <AlarmClock className="h-4 w-4" />
          Pengingat Terjadwal
        </button>
      </div>

      {activeTab === 'reminders' ? (
        <RemindersTab />
      ) : (
        <div className="space-y-4">
          {/* Type filters */}
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap gap-1.5">
              {[
                { value: 'all', label: 'Semua' },
                { value: 'reminder', label: 'Reminder' },
                { value: 'upcoming_deadline', label: 'Deadline' },
                { value: 'overdue_task', label: 'Overdue' },
                { value: 'project_milestone', label: 'Milestone' },
                { value: 'system', label: 'Sistem' },
              ].map((item) => (
                <button
                  key={item.value}
                  type="button"
                  onClick={() => setTypeFilter(item.value)}
                  className={`rounded-lg px-3 py-1.5 text-xs font-medium transition-colors cursor-pointer ${
                    typeFilter === item.value
                      ? 'bg-brand text-white'
                      : 'border border-line bg-surface text-ink-secondary hover:bg-surface-elevated hover:text-ink'
                  }`}
                >
                  {item.label}
                </button>
              ))}
            </div>

            <label className="inline-flex items-center gap-2 text-xs font-medium text-ink-secondary cursor-pointer">
              <input
                type="checkbox"
                checked={unreadOnly}
                onChange={(e) => setUnreadOnly(e.target.checked)}
                className="h-4 w-4 rounded accent-brand"
              />
              Hanya belum dibaca
            </label>
          </div>

          {isLoading ? (
            <div className="space-y-2.5">
              {[1, 2, 3].map((n) => (
                <div key={n} className="h-20 animate-pulse rounded-xl border border-line bg-surface" />
              ))}
            </div>
          ) : notifications.length === 0 ? (
            <Card className="flex flex-col items-center justify-center py-14 text-center">
              <div className="mb-3 flex h-12 w-12 items-center justify-center rounded-xl bg-brand-soft text-brand-strong">
                <Bell className="h-6 w-6" />
              </div>
              <h2 className="text-base font-semibold text-ink">Tidak ada notifikasi</h2>
              <p className="mt-1 max-w-sm text-sm text-ink-secondary">
                Semua pemberitahuan dari pengingat, deadline, dan milestone akan muncul di sini.
              </p>
            </Card>
          ) : (
            <div className="space-y-2.5">
              {notifications.map((notif) => {
                const meta = TYPE_META[notif.type] ?? TYPE_META.system
                const Icon = meta.icon
                const isUnread = notif.read_at === null

                return (
                  <Card
                    key={notif.id}
                    className={`flex flex-wrap items-start justify-between gap-3 p-4 transition-colors ${
                      isUnread ? 'border-brand/40 bg-brand-soft/20' : ''
                    }`}
                  >
                    <div className="flex min-w-0 flex-1 items-start gap-3">
                      <div className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-surface-elevated text-brand-strong">
                        <Icon className="h-4 w-4" />
                      </div>
                      <div className="min-w-0 flex-1 space-y-1">
                        <div className="flex flex-wrap items-center gap-2">
                          <Badge variant={meta.variant}>{meta.label}</Badge>
                          {isUnread && (
                            <span className="text-[11px] font-semibold text-brand-strong">Belum dibaca</span>
                          )}
                          <span className="text-[11px] text-ink-muted">
                            {new Date(notif.created_at).toLocaleString('id-ID')}
                          </span>
                        </div>
                        <p className="text-sm font-semibold text-ink">{notif.title}</p>
                        <p className="text-xs text-ink-secondary">{notif.message}</p>
                      </div>
                    </div>

                    <div className="flex items-center gap-1.5">
                      {notif.related_type && (
                        <Button
                          size="sm"
                          variant="secondary"
                          onClick={() => {
                            if (isUnread) readMutation.mutate(notif.id)
                            navigate(resolveNotificationTarget(notif))
                          }}
                        >
                          <ExternalLink className="h-3.5 w-3.5" />
                          Buka
                        </Button>
                      )}
                      {isUnread && (
                        <Button
                          size="sm"
                          variant="ghost"
                          onClick={() => readMutation.mutate(notif.id)}
                          aria-label="Tandai dibaca"
                        >
                          <Check className="h-4 w-4" />
                        </Button>
                      )}
                      <Button
                        size="icon"
                        variant="ghost"
                        onClick={() => deleteMutation.mutate(notif.id)}
                        aria-label="Hapus notifikasi"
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
      )}
    </div>
  )
}
