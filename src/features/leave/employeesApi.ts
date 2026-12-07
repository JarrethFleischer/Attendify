import { APP_CONFIG } from '../../config/constants'
import { readSession, type Session } from '../auth/session'

export interface ApiEmployee {
  id: number
  employee_id: string
  full_name: string
  first_name?: string
  last_name?: string
  dob?: string
  email: string
  phone: string
  role: string
  role_id?: number
  status: string
  leaves_count: number
  department: { id: number; name: string } | null
  office: { id: number; name: string } | null
}

interface EmployeePage {
  data?: ApiEmployee[]
  meta?: { current_page?: number; last_page?: number }
}

export async function fetchAdminStaff(): Promise<ApiEmployee[]> {
  return fetchEmployeePage(APP_CONFIG.api.endpoints.employees.staff, 'Staff could not be loaded.')
}

export async function fetchEmployees(): Promise<ApiEmployee[]> {
  return fetchEmployeePage(APP_CONFIG.api.endpoints.employees.list, 'Employees could not be loaded.')
}

async function fetchEmployeePage(path: string, fallback: string): Promise<ApiEmployee[]> {
  const session = readSession()
  if (!session?.token) throw new Error('Sign in again to load employees.')

  const rows: ApiEmployee[] = []
  let page = 1
  let lastPage = 1
  while (page <= lastPage) {
    const response = await fetch(`${APP_CONFIG.api.baseUrl}${path}?page=${page}`, {
      headers: {
        Accept: 'application/json',
        Authorization: `Bearer ${session.token}`,
      },
    })
    const body = (await response.json().catch(() => null)) as EmployeePage | null
    if (!response.ok || !body?.data) {
      if (response.status === 401) throw new Error('Your session has expired. Sign in again.')
      if (response.status === 403) throw new Error('This account is not allowed to load the employee list.')
      throw new Error(fallback)
    }
    rows.push(...body.data)
    lastPage = body.meta?.last_page ?? 1
    page += 1
  }
  return rows
}

export interface ApiDepartment {
  id: number
  name: string
  status: string
}

export interface DepartmentInput {
  name: string
  status?: number
}

function departmentHeaders(): Record<string, string> {
  const session = readSession()
  if (!session?.token) throw new Error('Sign in again to manage departments.')
  return { Accept: 'application/json', Authorization: `Bearer ${session.token}` }
}

async function departmentError(response: Response, fallback: string) {
  if (response.status === 401) return 'Your session has expired. Sign in again.'
  if (response.status === 403) return 'This account is not allowed to manage departments.'
  const data = (await response.json().catch(() => null)) as { message?: string; errors?: Record<string, string[]> } | null
  const detail = data?.errors ? Object.values(data.errors).flat().join(' ') : ''
  return detail || data?.message || fallback
}

function unwrapDepartment(raw: unknown): ApiDepartment | null {
  if (!raw || typeof raw !== 'object') return null
  const record = raw as Record<string, unknown>
  if (record.data && typeof record.data === 'object') return record.data as ApiDepartment
  return 'id' in record ? (record as unknown as ApiDepartment) : null
}

export async function fetchDepartments(): Promise<ApiDepartment[]> {
  const session = readSession()
  if (!session?.token) throw new Error('Sign in again to load departments.')
  const rows: ApiDepartment[] = []
  let page = 1
  let lastPage = 1
  while (page <= lastPage) {
    const response = await fetch(`${APP_CONFIG.api.baseUrl}${APP_CONFIG.api.endpoints.departments.list}?page=${page}`, {
      headers: { Accept: 'application/json', Authorization: `Bearer ${session.token}` },
    })
    const body = (await response.json().catch(() => null)) as { data?: ApiDepartment[]; meta?: { last_page?: number } } | null
    if (!response.ok || !body?.data) {
      if (response.status === 401) throw new Error('Your session has expired. Sign in again.')
      if (response.status === 403) throw new Error('This account is not allowed to load departments.')
      throw new Error('Departments could not be loaded.')
    }
    rows.push(...body.data)
    lastPage = body.meta?.last_page ?? 1
    page += 1
  }
  return rows
}

export async function fetchDepartment(id: number): Promise<ApiDepartment> {
  const response = await fetch(`${APP_CONFIG.api.baseUrl}${APP_CONFIG.api.endpoints.departments.get(id)}`, {
    headers: departmentHeaders(),
  })
  if (!response.ok) throw new Error(await departmentError(response, 'Department could not be loaded.'))
  const department = unwrapDepartment(await response.json().catch(() => null))
  if (!department) throw new Error('Department could not be loaded.')
  return department
}

export async function createDepartment(input: DepartmentInput): Promise<ApiDepartment> {
  const response = await fetch(`${APP_CONFIG.api.baseUrl}${APP_CONFIG.api.endpoints.departments.create}`, {
    method: 'POST',
    headers: { ...departmentHeaders(), 'Content-Type': 'application/json' },
    body: JSON.stringify({ name: input.name, ...(input.status !== undefined ? { status: input.status } : {}) }),
  })
  if (!response.ok) throw new Error(await departmentError(response, 'Department could not be created.'))
  const department = unwrapDepartment(await response.json().catch(() => null))
  if (!department) throw new Error('Department was created but the response could not be read.')
  return department
}

export async function updateDepartment(id: number, input: DepartmentInput): Promise<ApiDepartment> {
  const response = await fetch(`${APP_CONFIG.api.baseUrl}${APP_CONFIG.api.endpoints.departments.update(id)}`, {
    method: 'PUT',
    headers: { ...departmentHeaders(), 'Content-Type': 'application/json' },
    body: JSON.stringify({ name: input.name, ...(input.status !== undefined ? { status: input.status } : {}) }),
  })
  if (!response.ok) throw new Error(await departmentError(response, 'Department could not be updated.'))
  const department = unwrapDepartment(await response.json().catch(() => null))
  if (!department) throw new Error('Department was updated but the response could not be read.')
  return department
}

export async function deleteDepartment(id: number): Promise<void> {
  const response = await fetch(`${APP_CONFIG.api.baseUrl}${APP_CONFIG.api.endpoints.departments.delete(id)}`, {
    method: 'DELETE',
    headers: departmentHeaders(),
  })
  if (!response.ok) throw new Error(await departmentError(response, 'Department could not be deleted.'))
}

export const DEFAULT_OFFICE_ID = 1
export const ADMIN_ROLE_ID = 1
export const EMPLOYEE_ROLE_ID = 2

export async function registerEmployee(input: { firstName: string; lastName: string; dob: string; email: string; phone: string; password?: string; departmentId: number; officeId?: number; role?: number }) {
  const session = readSession()
  if (!session?.token) throw new Error('Sign in again to add an employee.')
  const response = await fetch(`${APP_CONFIG.api.baseUrl}${APP_CONFIG.api.endpoints.employees.register}`, {
    method: 'POST',
    headers: {
      Accept: 'application/json',
      'Content-Type': 'application/json',
      Authorization: `Bearer ${session.token}`,
    },
    body: JSON.stringify({
      first_name: input.firstName,
      last_name: input.lastName,
      dob: input.dob,
      email: input.email,
      phone: input.phone,
      ...(input.password ? { password: input.password } : {}),
      department_id: input.departmentId,
      office_id: input.officeId ?? DEFAULT_OFFICE_ID,
      role: input.role ?? EMPLOYEE_ROLE_ID,
    }),
  })
  const data = (await response.json().catch(() => null)) as { message?: string; errors?: Record<string, string[]> } | null
  if (!response.ok) {
    const detail = data?.errors ? Object.values(data.errors).flat().join(' ') : ''
    if (response.status === 401) throw new Error('Your session has expired. Sign in again.')
    throw new Error(detail || data?.message || 'Employee could not be added.')
  }
}

export async function updateProfile(input: { userId: number; firstName: string; lastName: string; dob: string; email: string; phone: string; departmentId: number; officeId: number; role?: number }) {
  const session = readSession()
  if (!session?.token) throw new Error('Sign in again to update this profile.')
  const payload: Record<string, string | number> = {
    first_name: input.firstName,
    last_name: input.lastName,
    dob: input.dob,
    email: input.email,
    phone: input.phone,
    department_id: input.departmentId,
    office_id: input.officeId,
  }
  if (input.role !== undefined) payload.role = input.role
  const response = await fetch(`${APP_CONFIG.api.baseUrl}${APP_CONFIG.api.endpoints.employees.updateStaff(input.userId)}`, {
    method: 'PATCH',
    headers: {
      Accept: 'application/json',
      'Content-Type': 'application/json',
      Authorization: `Bearer ${session.token}`,
    },
    body: JSON.stringify(payload),
  })
  if (!response.ok) throw new Error(await profileError(response, 'Employee could not be updated.'))
  const saved = await fetch(`${APP_CONFIG.api.baseUrl}${APP_CONFIG.api.endpoints.employees.updateStaff(input.userId)}`, {
    headers: { Accept: 'application/json', Authorization: `Bearer ${session.token}` },
  })
  if (!saved.ok) return
  const body = (await saved.json().catch(() => null)) as { data?: ApiEmployee } | null
  const employee = body?.data
  if (!employee) return
  const departmentId = Number(employee.department?.id)
  if (departmentId !== input.departmentId) {
    throw new Error('The server saved the name, but it did not change the department.')
  }
}

export async function deactivateEmployee(userId: number) {
  const session = readSession()
  if (!session?.token) throw new Error('Sign in again to deactivate this employee.')
  const response = await fetch(`${APP_CONFIG.api.baseUrl}${APP_CONFIG.api.endpoints.employees.deactivate(userId)}`, {
    method: 'PATCH',
    headers: { Accept: 'application/json', Authorization: `Bearer ${session.token}` },
  })
  if (!response.ok) throw new Error(await profileError(response, 'Employee could not be deactivated.'))
}

async function profileError(response: Response, fallback: string) {
  const data = (await response.json().catch(() => null)) as { message?: string; errors?: Record<string, string[]> } | null
  const detail = data?.errors ? Object.values(data.errors).flat().join(' ') : ''
  if (response.status === 401) return 'Your session has expired. Sign in again.'
  return detail || data?.message || fallback
}

export function employeesForSession(employees: ApiEmployee[], session: Session | null, scope: 'own' | 'all') {
  if (scope === 'all') return employees
  if (!session) return []
  const name = session.name.trim().toLowerCase()
  const email = session.email.trim().toLowerCase()
  return employees.filter((employee) => {
    return employee.employee_id === session.id || employee.full_name.trim().toLowerCase() === name || employee.email.trim().toLowerCase() === email
  })
}
