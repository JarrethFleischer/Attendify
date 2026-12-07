import { APP_CONFIG } from '../../config/constants'
import { readSession } from '../auth/session'

export interface LeaveOption {
  id: number
  label: string
}

export async function fetchLeaveTypes(): Promise<LeaveOption[]> {
  const session = readSession()
  if (!session?.token) throw new Error('Sign in again to load leave types.')
  const response = await fetch(`${APP_CONFIG.api.baseUrl}${APP_CONFIG.api.endpoints.leaves.options}`, {
    headers: { Accept: 'application/json', Authorization: `Bearer ${session.token}` },
  })
  if (!response.ok) throw new Error(await apiError(response, 'Leave types could not be loaded.'))
  const body = (await response.json()) as { leave_types?: LeaveOption[] }
  return body.leave_types ?? []
}

export const DEFAULT_OFFICE_ID = 1
export const APPROVED_STATUS = 2 as const
export const REJECTED_STATUS = 3 as const

export type LeaveReviewStatus = typeof APPROVED_STATUS | typeof REJECTED_STATUS
export type LeaveStatusValue = string | number
export type NormalizedLeaveStatus = 'pending' | 'approved' | 'rejected'

export function normalizeLeaveStatus(status: LeaveStatusValue | null | undefined): NormalizedLeaveStatus {
  if (typeof status === 'number') {
    if (status === APPROVED_STATUS) return 'approved'
    if (status === REJECTED_STATUS) return 'rejected'
    return 'pending'
  }
  const value = (status ?? '').trim().toLowerCase()
  if (value === String(APPROVED_STATUS) || value.includes('approv')) return 'approved'
  if (value === String(REJECTED_STATUS) || value.includes('reject') || value.includes('denied') || value.includes('declin')) return 'rejected'
  return 'pending'
}

export function leaveStatusLabel(status: LeaveStatusValue | null | undefined) {
  const normalized = normalizeLeaveStatus(status)
  if (normalized === 'approved') return 'Approved'
  if (normalized === 'rejected') return 'Rejected'
  return 'Pending'
}

export function isLeaveResolved(status: LeaveStatusValue | null | undefined) {
  return normalizeLeaveStatus(status) !== 'pending'
}

export function isLeaveOwnedBy(
  leave: { user_id: number; employee?: { id: number; employee_id: string } | null },
  sessionId: string | null | undefined,
) {
  const target = sessionId?.trim().toLowerCase()
  if (!target) return false
  const candidates = [
    String(leave.user_id),
    leave.employee?.employee_id ?? '',
    leave.employee?.id != null ? String(leave.employee.id) : '',
  ]
  return candidates.some((candidate) => candidate.trim().toLowerCase() === target)
}

interface ApiError {
  message?: string
  errors?: Record<string, string[]>
}

export interface EmployeeLeave {
  id: number
  user_id: number
  leave_type: string
  start_date: string
  end_date: string
  days: number
  reason: string
  status: LeaveStatusValue
  office: { id: number; name: string } | null
  reviewed_at: string | null
  created_at: string
}

export interface AdminLeave extends EmployeeLeave {
  employee: { id: number; employee_id: string; name: string; email: string } | null
}

interface AdminLeavePage {
  data?: AdminLeave[]
  meta?: { current_page?: number; last_page?: number }
}

export async function fetchMyLeaves(): Promise<AdminLeave[]> {
  const session = readSession()
  if (!session?.token) throw new Error('Sign in again to load leave.')
  const rows: AdminLeave[] = []
  let page = 1
  let lastPage = 1
  while (page <= lastPage) {
    const response = await fetch(`${APP_CONFIG.api.baseUrl}${APP_CONFIG.api.endpoints.leaves.mine}?page=${page}`, {
      headers: { Accept: 'application/json', Authorization: `Bearer ${session.token}` },
    })
    if (!response.ok) throw new Error(await apiError(response, 'Leave records could not be loaded.'))
    const body = (await response.json()) as AdminLeavePage
    rows.push(...(body.data ?? []))
    lastPage = body.meta?.last_page ?? 1
    page += 1
  }
  const name = session.name.trim().toLowerCase()
  return rows.filter((leave) => {
    const employeeName = leave.employee?.name?.trim().toLowerCase()
    if (!employeeName) return true
    return employeeName === name
  })
}

export async function fetchAdminLeaves(): Promise<AdminLeave[]> {
  const session = readSession()
  if (!session?.token) throw new Error('Sign in again to load leave.')
  const rows: AdminLeave[] = []
  let page = 1
  let lastPage = 1
  while (page <= lastPage) {
    const response = await fetch(`${APP_CONFIG.api.baseUrl}${APP_CONFIG.api.endpoints.leaves.list}?page=${page}`, {
      headers: { Accept: 'application/json', Authorization: `Bearer ${session.token}` },
    })
    if (!response.ok) throw new Error(await apiError(response, 'Leave records could not be loaded.'))
    const body = (await response.json()) as AdminLeavePage
    rows.push(...(body.data ?? []))
    lastPage = body.meta?.last_page ?? 1
    page += 1
  }
  return rows
}

export interface EmployeeLeaveReport {
  employee: { id: number; full_name: string; employee_id: string; email: string }
  summary: { total: number; pending: number; approved: number; rejected: number; approved_days_2026: number }
  leaves: EmployeeLeave[]
}

interface LeavePage {
  employee: EmployeeLeaveReport['employee']
  summary: EmployeeLeaveReport['summary']
  leaves?: { data?: EmployeeLeave[]; meta?: { current_page?: number; last_page?: number } }
}

async function apiError(response: Response, fallback: string) {
  const data = (await response.json().catch(() => null)) as ApiError | null
  const detail = data?.errors ? Object.values(data.errors).flat().join(' ') : ''
  if (response.status === 401) return 'Your session has expired. Sign in again.'
  return detail || data?.message || fallback
}

export async function fetchEmployeeLeaves(employeeId: number): Promise<EmployeeLeaveReport> {
  const session = readSession()
  if (!session?.token) throw new Error('Sign in again to view leave.')
  const rows: EmployeeLeave[] = []
  let page = 1
  let lastPage = 1
  let employee: EmployeeLeaveReport['employee'] | null = null
  let summary: EmployeeLeaveReport['summary'] | null = null
  while (page <= lastPage) {
    const response = await fetch(`${APP_CONFIG.api.baseUrl}${APP_CONFIG.api.endpoints.leaves.forEmployee(employeeId)}?page=${page}`, {
      headers: { Accept: 'application/json', Authorization: `Bearer ${session.token}` },
    })
    if (!response.ok) throw new Error(await apiError(response, 'Leave records could not be loaded.'))
    const body = (await response.json()) as LeavePage
    employee = body.employee
    summary = body.summary
    rows.push(...(body.leaves?.data ?? []))
    lastPage = body.leaves?.meta?.last_page ?? 1
    page += 1
  }
  if (!employee || !summary) throw new Error('Leave records could not be loaded.')
  return { employee, summary, leaves: rows }
}

export async function updateLeave(id: number, input: { leaveType: number; startDate: string; endDate: string; reason: string; officeId?: number }) {
  const session = readSession()
  if (!session?.token) throw new Error('Sign in again to update leave.')
  const response = await fetch(`${APP_CONFIG.api.baseUrl}${APP_CONFIG.api.endpoints.leaves.update(id)}`, {
    method: 'PUT',
    headers: {
      Accept: 'application/json',
      'Content-Type': 'application/json',
      Authorization: `Bearer ${session.token}`,
    },
    body: JSON.stringify({
      office_id: input.officeId ?? DEFAULT_OFFICE_ID,
      leave_type: input.leaveType,
      start_date: input.startDate,
      end_date: input.endDate,
      reason: input.reason,
    }),
  })
  if (!response.ok) throw new Error(await apiError(response, 'Leave could not be updated.'))
}

export async function reviewLeave(id: number, status: LeaveReviewStatus = APPROVED_STATUS) {
  const session = readSession()
  if (!session?.token) throw new Error('Sign in again to review leave.')
  const response = await fetch(`${APP_CONFIG.api.baseUrl}${APP_CONFIG.api.endpoints.leaves.review(id)}`, {
    method: 'POST',
    headers: {
      Accept: 'application/json',
      'Content-Type': 'application/json',
      Authorization: `Bearer ${session.token}`,
    },
    body: JSON.stringify({ status }),
  })
  if (!response.ok) throw new Error(await apiError(response, 'Leave could not be reviewed.'))
}

export async function deleteLeave(id: number) {
  const session = readSession()
  if (!session?.token) throw new Error('Sign in again to delete leave.')
  const response = await fetch(`${APP_CONFIG.api.baseUrl}${APP_CONFIG.api.endpoints.leaves.delete(id)}`, {
    method: 'DELETE',
    headers: { Accept: 'application/json', Authorization: `Bearer ${session.token}` },
  })
  if (!response.ok) throw new Error(await apiError(response, 'Leave could not be deleted.'))
}

export function leaveTypeId(label: string, types: LeaveOption[]) {
  const match = types.find((type) => type.label.toLowerCase() === label.trim().toLowerCase())
  return match?.id ?? types[0]?.id ?? 1
}

export function toIsoDate(value: string) {
  const parsed = new Date(value)
  if (Number.isNaN(parsed.getTime())) return value
  const month = String(parsed.getMonth() + 1).padStart(2, '0')
  const day = String(parsed.getDate()).padStart(2, '0')
  return `${parsed.getFullYear()}-${month}-${day}`
}

export async function createLeave(input: { leaveType: number; startDate: string; endDate: string; reason: string; officeId?: number }) {
  const session = readSession()
  if (!session?.token) throw new Error('Sign in again to submit leave.')

  const response = await fetch(`${APP_CONFIG.api.baseUrl}${APP_CONFIG.api.endpoints.leaves.create}`, {
    method: 'POST',
    headers: {
      Accept: 'application/json',
      'Content-Type': 'application/json',
      Authorization: `Bearer ${session.token}`,
    },
    body: JSON.stringify({
      office_id: input.officeId ?? DEFAULT_OFFICE_ID,
      leave_type: input.leaveType,
      start_date: input.startDate,
      end_date: input.endDate,
      reason: input.reason,
    }),
  })

  const data = (await response.json().catch(() => null)) as ApiError | null
  if (!response.ok) {
    const detail = data?.errors ? Object.values(data.errors).flat().join(' ') : ''
    if (response.status === 401) throw new Error('Your session has expired. Sign in again.')
    throw new Error(detail || data?.message || 'Leave could not be submitted.')
  }
}

export async function exportLeaveReport(input: {
  search?: string
  employeeId?: string
  departmentId?: number
  dateFrom?: string
  dateTo?: string
  leaveType?: number
  status?: number
}) {
  const session = readSession()
  if (!session?.token) throw new Error('Sign in again to export the leave report.')
  const payload: Record<string, string | number> = {}
  if (input.search) payload.search = input.search
  if (input.employeeId) payload.employee_id = input.employeeId
  if (input.departmentId) payload.department_id = input.departmentId
  if (input.dateFrom) payload.date_from = input.dateFrom
  if (input.dateTo) payload.date_to = input.dateTo
  if (input.leaveType) payload.leave_type = input.leaveType
  if (input.status) payload.status = input.status
  const response = await fetch(`${APP_CONFIG.api.baseUrl}${APP_CONFIG.api.endpoints.leaves.report}`, {
    method: 'POST',
    headers: {
      Accept: 'text/csv, application/json',
      'Content-Type': 'application/json',
      Authorization: `Bearer ${session.token}`,
    },
    body: JSON.stringify(payload),
  })
  if (!response.ok) throw new Error(await apiError(response, 'The leave report could not be exported.'))
  const blob = await response.blob()
  const url = URL.createObjectURL(blob)
  const link = document.createElement('a')
  link.href = url
  link.download = `Attendify_Leave_Report_${new Date().toISOString().split('T')[0]}.csv`
  document.body.appendChild(link)
  link.click()
  link.remove()
  URL.revokeObjectURL(url)
}
