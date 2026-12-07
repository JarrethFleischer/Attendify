import { APP_CONFIG } from '../../config/constants'
import { readSession, type Session } from './session'

export interface LoginUser {
  id: number
  employee_id: string
  full_name: string
  email: string
  role: string
  status: string
}

interface LoginResponse {
  message?: string
  token?: string
  user?: LoginUser
}

export async function loginWithApi(email: string, password: string): Promise<Session> {
  const response = await fetch(`${APP_CONFIG.api.baseUrl}${APP_CONFIG.api.endpoints.auth.login}`, {
    method: 'POST',
    headers: {
      Accept: 'application/json',
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({ email: email.trim(), password }),
  })

  const data = (await response.json().catch(() => null)) as LoginResponse | null
  if (!response.ok || !data?.token || !data.user) {
    throw new Error(data?.message || 'That email and password were not accepted.')
  }

  const isAdmin = /admin/i.test(data.user.role)
  return {
    role: isAdmin ? 'admin' : 'staff',
    id: data.user.employee_id || String(data.user.id),
    name: data.user.full_name,
    email: data.user.email,
    jobTitle: data.user.role,
    department: '',
    token: data.token,
  }
}

export async function logoutWithApi() {
  const session = readSession()
  if (!session?.token) return
  await fetch(`${APP_CONFIG.api.baseUrl}${APP_CONFIG.api.endpoints.auth.logout}`, {
    method: 'POST',
    headers: {
      Accept: 'application/json',
      Authorization: `Bearer ${session.token}`,
    },
  })
}

interface ProfileResponse {
  message?: string
  data?: LoginUser
  user?: LoginUser
}

export async function fetchProfile(): Promise<LoginUser> {
  const session = readSession()
  if (!session?.token) throw new Error('Sign in again to view your profile.')
  const response = await fetch(`${APP_CONFIG.api.baseUrl}${APP_CONFIG.api.endpoints.auth.me}`, {
    headers: { Accept: 'application/json', Authorization: `Bearer ${session.token}` },
  })
  const data = (await response.json().catch(() => null)) as ProfileResponse | null
  const user = data?.data ?? data?.user
  if (!response.ok || !user) {
    if (response.status === 401) throw new Error('Your session has expired. Sign in again.')
    throw new Error(data?.message || 'Your profile could not be loaded.')
  }
  return user
}

export interface UpdatePasswordInput {
  currentPassword: string
  password: string
  passwordConfirmation: string
}

export async function updatePassword(input: UpdatePasswordInput): Promise<void> {
  const session = readSession()
  if (!session?.token) throw new Error('Sign in again to change your password.')
  const response = await fetch(`${APP_CONFIG.api.baseUrl}${APP_CONFIG.api.endpoints.auth.updatePassword}`, {
    method: 'POST',
    headers: {
      Accept: 'application/json',
      'Content-Type': 'application/json',
      Authorization: `Bearer ${session.token}`,
    },
    body: JSON.stringify({
      current_password: input.currentPassword,
      password: input.password,
      password_confirmation: input.passwordConfirmation,
    }),
  })
  if (!response.ok) {
    const data = (await response.json().catch(() => null)) as { message?: string; errors?: Record<string, string[]> } | null
    const detail = data?.errors ? Object.values(data.errors).flat().join(' ') : ''
    if (response.status === 401) throw new Error('Your session has expired. Sign in again.')
    throw new Error(detail || data?.message || 'Your password could not be updated.')
  }
}
