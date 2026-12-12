import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { Bell, CheckCheck } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { Button } from '@/components/ui/Button'
import type { AppNotification } from '@/types/work'
import {
  fetchNotifications,
  fetchUnreadCount,
  markAllNotificationsRead,
  markNotificationRead,
} from './notificationsApi'

export function resolveNotificationTarget(notif: AppNotification): string {
  if (notif.related_type === 'project' && notif.related_id) {
    return `/projects/${notif.related_id}`
  }
  if (notif.related_type === 'task') {
    return '/tasks'
  }
  if (notif.related_type === 'goal') {
    return '/goals'
  }
  if (notif.related_type === 'idea') {
    return '/ideas'
  }
  return '/notifications'
}

export function NotificationBell() {
  const queryClient = useQueryClient()
  const navigate = useNavigate()
  const [open, setOpen] = useState(false)
  const containerRef = useRef<HTMLDivElement>(null)

  const { data: unreadCount = 0 } = useQuery({
    queryKey: ['notifications', 'unread-count'],
    queryFn: fetchUnreadCount,
    refetchInterval: 30000,
  })

  const { data: preview } = useQuery({
    queryKey: ['notifications', 'preview'],
    queryFn: () => fetchNotifications({ limit: 6 }),
    enabled: open,
  })

  const readOne = useMutation({
    mutationFn: (id: number) => markNotificationRead(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['notifications'] })
    },
  })

  const readAll = useMutation({
    mutationFn: markAllNotificationsRead,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['notifications'] })
    },
  })

  useEffect(() => {
    function handleOutside(event: MouseEvent) {
      if (containerRef.current && !containerRef.current.contains(event.target as Node)) {
        setOpen(false)
      }
    }
    if (open) {
      document.addEventListener('mousedown', handleOutside)
    }
    return () => document.removeEventListener('mousedown', handleOutside)
  }, [open])

  return (
    <div ref={containerRef} className="relative">
      <Button
        variant="ghost"
        size="icon"
        onClick={() => setOpen((v) => !v)}
        aria-label="Pusat Notifikasi"
        className="relative"
      >
        <Bell className="h-4 w-4" />
        {unreadCount > 0 && (
          <span className="absolute -top-0.5 -right-0.5 flex h-4 min-w-4 items-center justify-center rounded-full bg-danger px-1 text-[10px] font-bold text-white">
            {unreadCount > 99 ? '99+' : unreadCount}
          </span>
        )}
      </Button>

      {open && (
        <div className="absolute right-0 z-50 mt-2 w-80 overflow-hidden rounded-xl border border-line bg-surface shadow-xl sm:w-96">
          <div className="flex items-center justify-between border-b border-line px-4 py-3">
            <div className="flex items-center gap-2">
              <span className="text-sm font-semibold text-ink">Notifikasi</span>
              {unreadCount > 0 && (
                <span className="rounded-full bg-brand-soft px-2 py-0.5 text-[11px] font-semibold text-brand-strong">
                  {unreadCount} baru
                </span>
              )}
            </div>
            {unreadCount > 0 && (
              <button
                type="button"
                onClick={() => readAll.mutate()}
                className="inline-flex items-center gap-1 text-xs font-medium text-brand-strong hover:underline cursor-pointer"
              >
                <CheckCheck className="h-3.5 w-3.5" />
                Tandai semua dibaca
              </button>
            )}
          </div>

          <div className="max-h-80 divide-y divide-line overflow-y-auto">
            {!preview?.notifications?.length ? (
              <p className="px-4 py-8 text-center text-xs text-ink-muted">
                Belum ada notifikasi saat ini.
              </p>
            ) : (
              preview.notifications.map((notif) => (
                <button
                  key={notif.id}
                  type="button"
                  onClick={() => {
                    if (!notif.read_at) {
                      readOne.mutate(notif.id)
                    }
                    setOpen(false)
                    navigate(resolveNotificationTarget(notif))
                  }}
                  className={`flex w-full items-start gap-2.5 px-4 py-3 text-left transition-colors hover:bg-surface-elevated cursor-pointer ${
                    notif.read_at ? 'opacity-75' : 'bg-brand-soft/30'
                  }`}
                >
                  <span
                    className={`mt-1.5 h-2 w-2 shrink-0 rounded-full ${
                      notif.read_at ? 'bg-transparent' : 'bg-brand'
                    }`}
                  />
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-xs font-semibold text-ink">{notif.title}</p>
                    <p className="mt-0.5 line-clamp-2 text-xs text-ink-secondary">{notif.message}</p>
                  </div>
                </button>
              ))
            )}
          </div>

          <div className="border-t border-line bg-surface-elevated px-4 py-2.5 text-center">
            <button
              type="button"
              onClick={() => {
                setOpen(false)
                navigate('/notifications')
              }}
              className="text-xs font-semibold text-brand-strong hover:underline cursor-pointer"
            >
              Lihat semua notifikasi & pengingat
            </button>
          </div>
        </div>
      )}
    </div>
  )
}
