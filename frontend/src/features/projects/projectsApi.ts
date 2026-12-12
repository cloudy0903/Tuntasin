import { apiRequest, ensureCsrfCookie } from '@/lib/api'
import type { Priority, Project, ProjectMilestone, ProjectStatus } from '@/types/work'

export interface ProjectPayload {
  name: string
  description?: string | null
  category_id?: number | null
  status?: ProjectStatus
  priority?: Priority
  start_date?: string | null
  target_completion_date?: string | null
  color?: string
  notes?: string | null
}

export async function fetchProjects(params?: {
  status?: string
  category_id?: number
  search?: string
}): Promise<Project[]> {
  const qs = new URLSearchParams()
  if (params?.status) qs.set('status', params.status)
  if (params?.category_id) qs.set('category_id', String(params.category_id))
  if (params?.search) qs.set('search', params.search)
  const query = qs.toString() ? `?${qs.toString()}` : ''
  const data = await apiRequest<{ projects: Project[] }>(`/api/projects${query}`)
  return data.projects
}

export async function fetchProject(id: number): Promise<Project> {
  const data = await apiRequest<{ project: Project }>(`/api/projects/${id}`)
  return data.project
}

export async function createProject(payload: ProjectPayload): Promise<Project> {
  await ensureCsrfCookie()
  const data = await apiRequest<{ project: Project }>('/api/projects', {
    method: 'POST',
    body: payload,
  })
  return data.project
}

export async function updateProject(id: number, payload: Partial<ProjectPayload>): Promise<Project> {
  await ensureCsrfCookie()
  const data = await apiRequest<{ project: Project }>(`/api/projects/${id}`, {
    method: 'PUT',
    body: payload,
  })
  return data.project
}

export async function archiveProject(id: number): Promise<void> {
  await ensureCsrfCookie()
  await apiRequest(`/api/projects/${id}/archive`, { method: 'POST' })
}

export async function deleteProject(id: number): Promise<void> {
  await ensureCsrfCookie()
  await apiRequest(`/api/projects/${id}`, { method: 'DELETE' })
}

export async function createMilestone(
  projectId: number,
  payload: { title: string; target_date?: string | null; description?: string | null }
): Promise<ProjectMilestone> {
  await ensureCsrfCookie()
  const data = await apiRequest<{ milestone: ProjectMilestone }>(
    `/api/projects/${projectId}/milestones`,
    { method: 'POST', body: payload }
  )
  return data.milestone
}

export async function updateMilestone(
  projectId: number,
  milestoneId: number,
  payload: Partial<{ title: string; status: 'pending' | 'completed'; target_date: string | null }>
): Promise<ProjectMilestone> {
  await ensureCsrfCookie()
  const data = await apiRequest<{ milestone: ProjectMilestone }>(
    `/api/projects/${projectId}/milestones/${milestoneId}`,
    { method: 'PUT', body: payload }
  )
  return data.milestone
}

export async function deleteMilestone(projectId: number, milestoneId: number): Promise<void> {
  await ensureCsrfCookie()
  await apiRequest(`/api/projects/${projectId}/milestones/${milestoneId}`, { method: 'DELETE' })
}
