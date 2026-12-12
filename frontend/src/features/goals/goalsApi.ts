import { apiRequest } from '@/lib/api'
import type { Goal, GoalMilestone, GoalStatus, GoalType } from '@/types/work'

export interface GoalPayload {
  title: string
  description?: string | null
  goal_type?: GoalType
  start_date?: string | null
  target_date?: string | null
  status?: GoalStatus
  progress?: number
  notes?: string | null
  project_ids?: number[]
}

export async function fetchGoals(params: {
  goal_type?: string
  status?: string
  search?: string
} = {}): Promise<Goal[]> {
  const qs = new URLSearchParams()
  if (params.goal_type && params.goal_type !== 'all') qs.set('goal_type', params.goal_type)
  if (params.status && params.status !== 'all') qs.set('status', params.status)
  if (params.search?.trim()) qs.set('search', params.search.trim())

  const query = qs.toString()
  const res = await apiRequest<{ goals: Goal[] }>(`/api/goals${query ? `?${query}` : ''}`)
  return res.goals
}

export async function createGoal(payload: GoalPayload): Promise<Goal> {
  const res = await apiRequest<{ goal: Goal }>('/api/goals', {
    method: 'POST',
    body: payload,
  })
  return res.goal
}

export async function updateGoal(id: number, payload: Partial<GoalPayload>): Promise<Goal> {
  const res = await apiRequest<{ goal: Goal }>(`/api/goals/${id}`, {
    method: 'PUT',
    body: payload,
  })
  return res.goal
}

export async function archiveGoal(id: number): Promise<void> {
  await apiRequest(`/api/goals/${id}/archive`, { method: 'POST' })
}

export async function deleteGoal(id: number): Promise<void> {
  await apiRequest(`/api/goals/${id}`, { method: 'DELETE' })
}

export async function createGoalMilestone(
  goalId: number,
  payload: { title: string; target_date?: string | null }
): Promise<{ milestone: GoalMilestone; goal: Goal }> {
  return apiRequest<{ milestone: GoalMilestone; goal: Goal }>(`/api/goals/${goalId}/milestones`, {
    method: 'POST',
    body: payload,
  })
}

export async function updateGoalMilestone(
  goalId: number,
  milestoneId: number,
  payload: { title?: string; target_date?: string | null; is_completed?: boolean }
): Promise<{ milestone: GoalMilestone; goal: Goal }> {
  return apiRequest<{ milestone: GoalMilestone; goal: Goal }>(
    `/api/goals/${goalId}/milestones/${milestoneId}`,
    {
      method: 'PUT',
      body: payload,
    }
  )
}

export async function deleteGoalMilestone(goalId: number, milestoneId: number): Promise<void> {
  await apiRequest(`/api/goals/${goalId}/milestones/${milestoneId}`, { method: 'DELETE' })
}
