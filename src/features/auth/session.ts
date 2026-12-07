import { DEFAULT_EMPLOYEES, ADMIN_PROFILE } from '../admin/data'

export const SESSION_KEY = 'attendify_session_v1'

export const ADMIN_PASSWORD = 'admin123'
export const STAFF_PASSWORD = 'staff123'

export interface Session {
  role: 'admin' | 'staff'
  id: string
  name: string
  email: string
  jobTitle: string
  department: string
  token: string
}

function normalize(value: string) {
  return value.trim().toLowerCase()
}

export function readSession(): Session | null {
  try {
    const raw = localStorage.getItem(SESSION_KEY)
    if (!raw) return null
    const parsed = JSON.parse(raw) as Session
    if ((parsed?.role !== 'admin' && parsed?.role !== 'staff') || !parsed.token) return null
    return parsed
  } catch {
    return null
  }
}

export function writeSession(session: Session) {
  localStorage.setItem(SESSION_KEY, JSON.stringify(session))
  window.dispatchEvent(new Event('attendify-session'))
}

export function clearSession() {
  localStorage.removeItem(SESSION_KEY)
  window.dispatchEvent(new Event('attendify-session'))
}

export function authenticate(username: string, password: string): Session | null {
  const key = normalize(username)
  const adminNames = [ADMIN_PROFILE.id, ADMIN_PROFILE.name, ADMIN_PROFILE.email]
  if (adminNames.some((value) => normalize(value) === key) && password === ADMIN_PASSWORD) {
    return {
      role: 'admin',
      id: ADMIN_PROFILE.id,
      name: ADMIN_PROFILE.name,
      email: ADMIN_PROFILE.email,
      jobTitle: ADMIN_PROFILE.role,
      department: ADMIN_PROFILE.department,
      token: 'local-admin',
    }
  }

  const employee = DEFAULT_EMPLOYEES.find((person) =>
    [person.id, person.name, person.email].some((value) => normalize(value) === key),
  )
  if (employee && password === STAFF_PASSWORD) {
    return {
      role: 'staff',
      id: employee.id,
      name: employee.name,
      email: employee.email,
      jobTitle: employee.role,
      department: employee.department,
      token: 'local-staff',
    }
  }

  return null
}
