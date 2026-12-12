export interface UserProfile {
  id: number
  name: string
  email: string
  avatar_path: string | null
  created_at: string
  updated_at: string
}

export interface UserSettings {
  id: number
  user_id: number
  language: 'id' | 'en'
  timezone: string
  date_format: 'DD/MM/YYYY' | 'YYYY-MM-DD' | 'MM/DD/YYYY'
  time_format: '24h' | '12h'
  theme: 'light' | 'dark' | 'system'
  notification_preferences: {
    in_app: boolean
    upcoming_deadline: boolean
    overdue_task: boolean
    project_milestone: boolean
  }
  reminder_defaults: {
    lead_minutes: number
    default_channel: 'in_app'
  }
}

export interface AuthResponse {
  user: UserProfile
  settings: UserSettings
}
