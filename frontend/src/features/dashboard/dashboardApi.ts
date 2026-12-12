import { apiRequest } from '@/lib/api'
import type { ActivityLog, Project, Task } from '@/types/work'

export interface DashboardData {
  timezone: string
  stats: {
    active_tasks: number
    today_tasks: number
    completed_tasks: number
    overdue_tasks: number
    active_projects: number
    upcoming_deadlines: number
  }
  priorities: Task[]
  today_tasks: Task[]
  upcoming_deadlines: Task[]
  active_projects: Project[]
  productivity: {
    date: string
    label: string
    completed: number
    created: number
  }[]
  recent_activities: ActivityLog[]
}

export async function fetchDashboard(): Promise<DashboardData> {
  return apiRequest<DashboardData>('/api/dashboard')
}
