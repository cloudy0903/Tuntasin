export type Priority = 'low' | 'medium' | 'high' | 'urgent'
export type TaskStatus = 'not_started' | 'in_progress' | 'waiting' | 'completed'
export type ProjectStatus = 'planning' | 'active' | 'on_hold' | 'completed' | 'archived'

export interface Category {
  id: number
  user_id: number
  name: string
  color: string
  icon: string
  archived_at: string | null
  total_tasks_count?: number
  completed_tasks_count?: number
  active_projects_count?: number
  created_at: string
  updated_at: string
}

export interface Subtask {
  id: number
  task_id: number
  title: string
  is_completed: boolean
  sort_order: number
}

export interface Tag {
  id: number
  name: string
  color: string
}

export interface Attachment {
  id: number
  file_name: string
  mime_type: string
  file_size: number
  created_at: string
}

export interface ProjectMilestone {
  id: number
  project_id: number
  title: string
  description: string | null
  target_date: string | null
  status: 'pending' | 'completed'
  completed_at: string | null
}

export interface Project {
  id: number
  user_id: number
  category_id: number | null
  name: string
  description: string | null
  status: ProjectStatus
  priority: Priority
  start_date: string | null
  target_completion_date: string | null
  color: string
  icon: string
  notes: string | null
  archived_at: string | null
  progress: number
  active_tasks_count?: number
  completed_tasks_count?: number
  milestones_count?: number
  completed_milestones_count?: number
  category?: Pick<Category, 'id' | 'name' | 'color' | 'icon'> | null
  tasks?: Task[]
  milestones?: ProjectMilestone[]
  attachments?: Attachment[]
  created_at: string
  updated_at: string
}

export interface Task {
  id: number
  user_id: number
  category_id: number | null
  project_id: number | null
  title: string
  description: string | null
  priority: Priority
  status: TaskStatus
  start_date: string | null
  due_date: string | null
  estimated_duration: number | null
  actual_duration: number | null
  notes: string | null
  completed_at: string | null
  archived_at: string | null
  is_overdue: boolean
  subtasks_count?: number
  completed_subtasks_count?: number
  attachments_count?: number
  category?: Pick<Category, 'id' | 'name' | 'color'> | null
  project?: Pick<Project, 'id' | 'name' | 'color' | 'status'> | null
  subtasks?: Subtask[]
  tags?: Tag[]
  attachments?: Attachment[]
  created_at: string
  updated_at: string
}

export interface ActivityLog {
  id: number
  action_type: string
  entity_type: string
  entity_id: number
  summary: string
  created_at: string
}

export interface PaginatedResponse<T> {
  data: T[]
  current_page: number
  last_page: number
  per_page: number
  total: number
}

export type IdeaStatus = 'inbox' | 'developing' | 'implemented' | 'archived'

export interface Idea {
  id: number
  user_id: number
  category_id: number | null
  title: string
  description: string | null
  status: IdeaStatus
  notes: string | null
  converted_task_id: number | null
  converted_project_id: number | null
  archived_at: string | null
  category?: Pick<Category, 'id' | 'name' | 'color' | 'icon'> | null
  tags?: Tag[]
  converted_task?: Pick<Task, 'id' | 'title' | 'status'> | null
  converted_project?: Pick<Project, 'id' | 'name' | 'status'> | null
  created_at: string
  updated_at: string
}

export type GoalType = 'short_term' | 'long_term'
export type GoalStatus = 'not_started' | 'in_progress' | 'completed' | 'on_hold' | 'cancelled'

export interface GoalMilestone {
  id: number
  goal_id: number
  title: string
  target_date: string | null
  is_completed: boolean
  completed_at: string | null
  sort_order: number
}

export interface Goal {
  id: number
  user_id: number
  title: string
  description: string | null
  goal_type: GoalType
  start_date: string | null
  target_date: string | null
  status: GoalStatus
  progress: number
  notes: string | null
  completed_at: string | null
  archived_at: string | null
  milestones_count?: number
  completed_milestones_count?: number
  milestones?: GoalMilestone[]
  projects?: Pick<Project, 'id' | 'name' | 'color' | 'status' | 'progress'>[]
  created_at: string
  updated_at: string
}

export type ReminderType = 'task' | 'deadline' | 'project' | 'milestone'
export type ReminderStatus = 'pending' | 'processing' | 'sent' | 'cancelled' | 'failed'

export interface Reminder {
  id: number
  user_id: number
  remindable_type: string
  remindable_id: number
  reminder_type: ReminderType
  title: string | null
  message: string | null
  remind_at: string
  status: ReminderStatus
  channel: string
  is_active: boolean
  sent_at: string | null
  last_error: string | null
  entity_label?: string | null
  created_at: string
  updated_at: string
}

export type NotificationType =
  | 'reminder'
  | 'upcoming_deadline'
  | 'overdue_task'
  | 'project_milestone'
  | 'system'

export interface AppNotification {
  id: number
  user_id: number
  type: NotificationType
  title: string
  message: string
  related_type: string | null
  related_id: number | null
  read_at: string | null
  created_at: string
  updated_at: string
}
