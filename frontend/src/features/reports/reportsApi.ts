import { apiRequest } from '@/lib/api'

export interface ReportFilters {
  period?: 'daily' | 'weekly' | 'monthly'
  date_from?: string
  date_to?: string
  category_id?: string
  project_id?: string
  status?: string
  priority?: string
}

export interface ReportOverview {
  filters: {
    period: 'daily' | 'weekly' | 'monthly'
    date_from: string
    date_to: string
    category_id: number | null
    project_id: number | null
    status: string
    priority: string
    timezone: string
  }
  summary: {
    total_tasks: number
    completed_tasks: number
    in_progress_tasks: number
    overdue_tasks: number
    completion_rate: number
    active_projects: number
    total_goals: number
    completed_goals: number
    avg_goal_progress: number
  }
  productivity_series: { label: string; created: number; completed: number }[]
  category_distribution: {
    category_id: number | null
    name: string
    color: string
    total: number
    completed: number
  }[]
  project_progress: {
    id: number
    name: string
    status: string
    priority: string
    progress: number
    active_tasks_count: number
    completed_tasks_count: number
    target_completion_date: string | null
  }[]
  goal_achievement: {
    id: number
    title: string
    goal_type: string
    status: string
    progress: number
    target_date: string | null
  }[]
  overdue_tasks: {
    id: number
    title: string
    priority: string
    status: string
    due_date: string | null
    category: string | null
    project: string | null
  }[]
}

export function buildReportQuery(filters: ReportFilters): string {
  const qs = new URLSearchParams()
  if (filters.period) qs.set('period', filters.period)
  if (filters.date_from) qs.set('date_from', filters.date_from)
  if (filters.date_to) qs.set('date_to', filters.date_to)
  if (filters.category_id) qs.set('category_id', filters.category_id)
  if (filters.project_id) qs.set('project_id', filters.project_id)
  if (filters.status && filters.status !== 'all') qs.set('status', filters.status)
  if (filters.priority && filters.priority !== 'all') qs.set('priority', filters.priority)
  const str = qs.toString()
  return str ? `?${str}` : ''
}

export async function fetchReportOverview(filters: ReportFilters): Promise<ReportOverview> {
  return apiRequest<ReportOverview>(`/api/reports/overview${buildReportQuery(filters)}`)
}
