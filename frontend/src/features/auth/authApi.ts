import { apiRequest, ensureCsrfCookie } from '@/lib/api'
import type { AuthResponse, UserProfile, UserSettings } from '@/types/auth'

export interface LoginPayload {
  email: string
  password: string
  remember?: boolean
}

export interface UpdateProfilePayload {
  name: string
  email: string
}

export interface ChangePasswordPayload {
  current_password: string
  password: string
  password_confirmation: string
}

export interface SessionResponse {
  authenticated: boolean
  user: UserProfile | null
  settings: UserSettings | null
}

let pendingSessionRequest: Promise<AuthResponse | null> | null = null

export async function fetchMe(): Promise<AuthResponse | null> {
  if (!pendingSessionRequest) {
    pendingSessionRequest = apiRequest<SessionResponse>('/api/auth/session')
      .then((res) =>
        res.authenticated && res.user && res.settings
          ? { user: res.user, settings: res.settings }
          : null
      )
      .finally(() => {
        pendingSessionRequest = null
      })
  }
  return pendingSessionRequest
}

export async function login(payload: LoginPayload): Promise<AuthResponse> {
  await ensureCsrfCookie()
  return apiRequest<AuthResponse>('/api/auth/login', {
    method: 'POST',
    body: payload,
  })
}

export async function logout(): Promise<void> {
  await ensureCsrfCookie()
  await apiRequest('/api/auth/logout', {
    method: 'POST',
  })
}

export async function updateProfile(
  payload: UpdateProfilePayload
): Promise<{ message: string; user: UserProfile }> {
  await ensureCsrfCookie()
  return apiRequest('/api/auth/profile', {
    method: 'PUT',
    body: payload,
  })
}

export async function changePassword(
  payload: ChangePasswordPayload
): Promise<{ message: string }> {
  await ensureCsrfCookie()
  return apiRequest('/api/auth/password', {
    method: 'PUT',
    body: payload,
  })
}
