import { apiRequest } from '@/lib/api'

export interface CalendarEventItem {
  id: string
  entity_type: 'task' | 'milestone' | 'reminder'
  entity_id: number
  title: string
  start: string | null
  end?: string | null
  allDay: boolean
  color: string
  extendedProps: Record<string, unknown>
}

export async function fetchCalendarEvents(params?: {
  start?: string
  end?: string
  category_id?: number
  project_id?: number
}): Promise<{ timezone: string; events: CalendarEventItem[] }> {
  const qs = new URLSearchParams()
  if (params?.start) qs.set('start', params.start)
  if (params?.end) qs.set('end', params.end)
  if (params?.category_id) qs.set('category_id', String(params.category_id))
  if (params?.project_id) qs.set('project_id', String(params.project_id))
  const query = qs.toString() ? `?${qs.toString()}` : ''
  return apiRequest(`/api/calendar/events${query}`)
}
