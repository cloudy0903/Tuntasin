import { apiRequest, ensureCsrfCookie } from '@/lib/api'
import type { UserSettings } from '@/types/auth'

export type UpdateSettingsPayload = Partial<
  Pick<
    UserSettings,
    | 'language'
    | 'timezone'
    | 'date_format'
    | 'time_format'
    | 'theme'
    | 'notification_preferences'
    | 'reminder_defaults'
  >
>

export async function fetchSettings(): Promise<{ settings: UserSettings }> {
  return apiRequest<{ settings: UserSettings }>('/api/settings')
}

export async function updateSettings(
  payload: UpdateSettingsPayload
): Promise<{ message: string; settings: UserSettings }> {
  await ensureCsrfCookie()
  return apiRequest<{ message: string; settings: UserSettings }>('/api/settings', {
    method: 'PUT',
    body: payload,
  })
}
