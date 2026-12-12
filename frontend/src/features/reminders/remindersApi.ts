import { apiRequest } from '@/lib/api'
import type { Reminder, ReminderType } from '@/types/work'

export interface ReminderPayload {
  entity_type: 'task' | 'project' | 'project_milestone' | 'goal_milestone'
  entity_id: number
  reminder_type?: ReminderType
  remind_at: string
  title?: string | null
  message?: string | null
  is_active?: boolean
}

export async function fetchReminders(params: {
  entity_type?: string
  entity_id?: number
  status?: string
} = {}): Promise<Reminder[]> {
  const qs = new URLSearchParams()
  if (params.entity_type) qs.set('entity_type', params.entity_type)
  if (params.entity_id) qs.set('entity_id', String(params.entity_id))
  if (params.status && params.status !== 'all') qs.set('status', params.status)

  const query = qs.toString()
  const res = await apiRequest<{ reminders: Reminder[] }>(`/api/reminders${query ? `?${query}` : ''}`)
  return res.reminders
}

export async function createReminder(payload: ReminderPayload): Promise<Reminder> {
  const res = await apiRequest<{ reminder: Reminder }>('/api/reminders', {
    method: 'POST',
    body: payload,
  })
  return res.reminder
}

export async function updateReminder(
  id: number,
  payload: Partial<Pick<ReminderPayload, 'remind_at' | 'reminder_type' | 'title' | 'message' | 'is_active'>>
): Promise<Reminder> {
  const res = await apiRequest<{ reminder: Reminder }>(`/api/reminders/${id}`, {
    method: 'PUT',
    body: payload,
  })
  return res.reminder
}

export async function deleteReminder(id: number): Promise<void> {
  await apiRequest(`/api/reminders/${id}`, { method: 'DELETE' })
}
