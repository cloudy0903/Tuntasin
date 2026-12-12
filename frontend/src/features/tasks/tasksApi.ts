import { apiRequest, ensureCsrfCookie } from '@/lib/api'
import type { Attachment, PaginatedResponse, Priority, Subtask, Task, TaskStatus } from '@/types/work'

export interface TaskQueryParams {
  view?: 'all' | 'my_day' | 'upcoming' | 'overdue' | 'completed' | 'inbox'
  project_id?: number
  category_id?: number
  priority?: Priority
  status?: TaskStatus
  search?: string
  page?: number
  per_page?: number
}

export interface TaskPayload {
  title: string
  description?: string | null
  category_id?: number | null
  project_id?: number | null
  priority?: Priority
  status?: TaskStatus
  start_date?: string | null
  due_date?: string | null
  estimated_duration?: number | null
  actual_duration?: number | null
  notes?: string | null
  tags?: string[]
}

export async function fetchTasks(params: TaskQueryParams = {}): Promise<PaginatedResponse<Task>> {
  const qs = new URLSearchParams()
  Object.entries(params).forEach(([key, value]) => {
    if (value !== undefined && value !== null && value !== '') {
      qs.set(key, String(value))
    }
  })
  const query = qs.toString() ? `?${qs.toString()}` : ''
  return apiRequest<PaginatedResponse<Task>>(`/api/tasks${query}`)
}

export async function fetchTask(id: number): Promise<Task> {
  const data = await apiRequest<{ task: Task }>(`/api/tasks/${id}`)
  return data.task
}

export async function createTask(payload: TaskPayload): Promise<Task> {
  await ensureCsrfCookie()
  const data = await apiRequest<{ task: Task }>('/api/tasks', { method: 'POST', body: payload })
  return data.task
}

export async function updateTask(id: number, payload: Partial<TaskPayload>): Promise<Task> {
  await ensureCsrfCookie()
  const data = await apiRequest<{ task: Task }>(`/api/tasks/${id}`, { method: 'PUT', body: payload })
  return data.task
}

export async function completeTask(id: number): Promise<Task> {
  await ensureCsrfCookie()
  const data = await apiRequest<{ task: Task }>(`/api/tasks/${id}/complete`, { method: 'POST' })
  return data.task
}

export async function reopenTask(id: number): Promise<Task> {
  await ensureCsrfCookie()
  const data = await apiRequest<{ task: Task }>(`/api/tasks/${id}/reopen`, { method: 'POST' })
  return data.task
}

export async function duplicateTask(id: number): Promise<Task> {
  await ensureCsrfCookie()
  const data = await apiRequest<{ task: Task }>(`/api/tasks/${id}/duplicate`, { method: 'POST' })
  return data.task
}

export async function archiveTask(id: number): Promise<void> {
  await ensureCsrfCookie()
  await apiRequest(`/api/tasks/${id}/archive`, { method: 'POST' })
}

export async function deleteTask(id: number): Promise<void> {
  await ensureCsrfCookie()
  await apiRequest(`/api/tasks/${id}`, { method: 'DELETE' })
}

export async function createSubtask(taskId: number, title: string): Promise<Subtask> {
  await ensureCsrfCookie()
  const data = await apiRequest<{ subtask: Subtask }>(`/api/tasks/${taskId}/subtasks`, {
    method: 'POST',
    body: { title },
  })
  return data.subtask
}

export async function updateSubtask(
  taskId: number,
  subtaskId: number,
  payload: Partial<Pick<Subtask, 'title' | 'is_completed'>>
): Promise<Subtask> {
  await ensureCsrfCookie()
  const data = await apiRequest<{ subtask: Subtask }>(`/api/tasks/${taskId}/subtasks/${subtaskId}`, {
    method: 'PUT',
    body: payload,
  })
  return data.subtask
}

export async function deleteSubtask(taskId: number, subtaskId: number): Promise<void> {
  await ensureCsrfCookie()
  await apiRequest(`/api/tasks/${taskId}/subtasks/${subtaskId}`, { method: 'DELETE' })
}

export async function uploadAttachment(
  attachableType: 'task' | 'project',
  attachableId: number,
  file: File
): Promise<Attachment> {
  await ensureCsrfCookie()
  const form = new FormData()
  form.append('attachable_type', attachableType)
  form.append('attachable_id', String(attachableId))
  form.append('file', file)
  const data = await apiRequest<{ attachment: Attachment }>('/api/attachments', {
    method: 'POST',
    body: form,
  })
  return data.attachment
}

export async function deleteAttachment(attachmentId: number): Promise<void> {
  await ensureCsrfCookie()
  await apiRequest(`/api/attachments/${attachmentId}`, { method: 'DELETE' })
}
