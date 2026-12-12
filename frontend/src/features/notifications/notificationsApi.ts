import { apiRequest } from '@/lib/api'
import type { AppNotification } from '@/types/work'

export interface NotificationListResponse {
  notifications: AppNotification[]
  unread_count: number
}

export async function fetchNotifications(params: {
  type?: string
  unread_only?: boolean
  limit?: number
} = {}): Promise<NotificationListResponse> {
  const qs = new URLSearchParams()
  if (params.type && params.type !== 'all') qs.set('type', params.type)
  if (params.unread_only) qs.set('unread_only', '1')
  if (params.limit) qs.set('limit', String(params.limit))

  const query = qs.toString()
  return apiRequest<NotificationListResponse>(`/api/notifications${query ? `?${query}` : ''}`)
}

export async function fetchUnreadCount(): Promise<number> {
  const res = await apiRequest<{ unread_count: number }>('/api/notifications/unread-count')
  return res.unread_count
}

export async function markNotificationRead(id: number): Promise<{ unread_count: number }> {
  return apiRequest<{ unread_count: number }>(`/api/notifications/${id}/read`, {
    method: 'POST',
  })
}

export async function markAllNotificationsRead(): Promise<{ unread_count: number }> {
  return apiRequest<{ unread_count: number }>('/api/notifications/read-all', {
    method: 'POST',
  })
}

export async function deleteNotification(id: number): Promise<{ unread_count: number }> {
  return apiRequest<{ unread_count: number }>(`/api/notifications/${id}`, {
    method: 'DELETE',
  })
}
