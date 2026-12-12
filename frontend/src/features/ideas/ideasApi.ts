import { apiRequest } from '@/lib/api'
import type { Idea, IdeaStatus, Priority, Project, ProjectStatus, Task } from '@/types/work'

export interface IdeaPayload {
  title: string
  description?: string | null
  category_id?: number | null
  status?: IdeaStatus
  notes?: string | null
  tags?: string[]
}

export async function fetchIdeas(params: {
  status?: string
  category_id?: string
  search?: string
} = {}): Promise<Idea[]> {
  const qs = new URLSearchParams()
  if (params.status && params.status !== 'all') qs.set('status', params.status)
  if (params.category_id) qs.set('category_id', params.category_id)
  if (params.search?.trim()) qs.set('search', params.search.trim())

  const query = qs.toString()
  const res = await apiRequest<{ ideas: Idea[] }>(`/api/ideas${query ? `?${query}` : ''}`)
  return res.ideas
}

export async function createIdea(payload: IdeaPayload): Promise<Idea> {
  const res = await apiRequest<{ idea: Idea }>('/api/ideas', {
    method: 'POST',
    body: payload,
  })
  return res.idea
}

export async function updateIdea(id: number, payload: Partial<IdeaPayload>): Promise<Idea> {
  const res = await apiRequest<{ idea: Idea }>(`/api/ideas/${id}`, {
    method: 'PUT',
    body: payload,
  })
  return res.idea
}

export async function archiveIdea(id: number): Promise<void> {
  await apiRequest(`/api/ideas/${id}/archive`, { method: 'POST' })
}

export async function deleteIdea(id: number): Promise<void> {
  await apiRequest(`/api/ideas/${id}`, { method: 'DELETE' })
}

export async function convertIdeaToTask(
  id: number,
  payload: { priority?: Priority; project_id?: number | null; due_date?: string | null } = {}
): Promise<{ task: Task; idea: Idea }> {
  return apiRequest<{ task: Task; idea: Idea }>(`/api/ideas/${id}/convert-to-task`, {
    method: 'POST',
    body: payload,
  })
}

export async function convertIdeaToProject(
  id: number,
  payload: { priority?: Priority; status?: ProjectStatus; target_completion_date?: string | null } = {}
): Promise<{ project: Project; idea: Idea }> {
  return apiRequest<{ project: Project; idea: Idea }>(`/api/ideas/${id}/convert-to-project`, {
    method: 'POST',
    body: payload,
  })
}
