import { APP_CONFIG } from '../../config/constants'
import { readSession } from '../auth/session'

export interface StaffAttendance {
  id: number
  date: string
  office: { id: number; name: string } | null
  status: string
  check_in_at: string | null
  check_in_lat: number | null
  check_in_lng: number | null
  check_out_at: string | null
  check_out_lat: number | null
  check_out_lng: number | null
  working_minutes: number | null
  working_duration: string | null
}

export interface AdminAttendanceSummary {
  period: { from: string; to: string }
  total_records: number
  on_time_count: number
  on_time_rate: number
  late_count: number
  total_hours: number
  total_duration: string
}

export interface AdminAttendanceEmployee {
  name?: string
  employee_code?: string
  employee_id?: string | number
  department?: string
  department_id?: string | number
}

export interface AdminAttendance {
  id: number
  date: string
  office: { id: number; name: string } | null
  status: string
  check_in_at: string | null
  check_in_lat: number | null
  check_in_lng: number | null
  check_out_at: string | null
  check_out_lat: number | null
  check_out_lng: number | null
  working_minutes: number | null
  working_duration: string | null
  employee: AdminAttendanceEmployee | null
}

async function readError(response: Response, fallback: string) {
  const data = (await response.json().catch(() => null)) as { message?: string } | null
  if (response.status === 401) return 'Your session has expired. Sign in again.'
  if (response.status === 403) return 'This account is not allowed to load attendance.'
  return data?.message || fallback
}

export interface AttendanceChartPoint {
  date: string
  full_date: string
  hours: number
}

export interface AttendanceMonth {
  label: string
  total: number
  on_time: number
  late: number
  on_time_rate: number
}

export async function fetchAttendanceChart(): Promise<{ chart: AttendanceChartPoint[]; month: AttendanceMonth | null }> {
  const session = readSession()
  if (!session?.token) throw new Error('Sign in again to load the attendance chart.')
  const response = await fetch(`${APP_CONFIG.api.baseUrl}${APP_CONFIG.api.endpoints.attendance.chart}`, {
    headers: { Accept: 'application/json', Authorization: `Bearer ${session.token}` },
  })
  if (!response.ok) throw new Error(await readError(response, 'The attendance chart could not be loaded.'))
  const body = (await response.json()) as { chart?: AttendanceChartPoint[]; month?: AttendanceMonth }
  return { chart: body.chart ?? [], month: body.month ?? null }
}

export async function checkInAttendance(lat: number, lng: number) {
  return postAttendance(APP_CONFIG.api.endpoints.attendance.checkIn, lat, lng, 'Clock in could not be recorded.')
}

export async function checkOutAttendance(lat: number, lng: number) {
  return postAttendance(APP_CONFIG.api.endpoints.attendance.checkOut, lat, lng, 'Clock out could not be recorded.')
}

async function postAttendance(path: string, lat: number, lng: number, fallback: string) {
  const session = readSession()
  if (!session?.token) throw new Error('Sign in again to record attendance.')
  const response = await fetch(`${APP_CONFIG.api.baseUrl}${path}`, {
    method: 'POST',
    headers: {
      Accept: 'application/json',
      'Content-Type': 'application/json',
      Authorization: `Bearer ${session.token}`,
    },
    body: JSON.stringify({ lat, lng }),
  })
  if (!response.ok) throw new Error(await readError(response, fallback))
}

export async function fetchStaffHistory(): Promise<StaffAttendance[]> {
  const session = readSession()
  if (!session?.token) throw new Error('Sign in again to load attendance.')
  const rows: StaffAttendance[] = []
  let page = 1
  let lastPage = 1
  while (page <= lastPage) {
    const response = await fetch(`${APP_CONFIG.api.baseUrl}${APP_CONFIG.api.endpoints.attendance.history}?page=${page}`, {
      headers: { Accept: 'application/json', Authorization: `Bearer ${session.token}` },
    })
    if (!response.ok) throw new Error(await readError(response, 'Attendance history could not be loaded.'))
    const body = (await response.json()) as { data?: StaffAttendance[]; meta?: { last_page?: number } }
    rows.push(...(body.data ?? []))
    lastPage = body.meta?.last_page ?? 1
    page += 1
  }
  return rows
}

export async function fetchAdminAttendances(): Promise<{ summary: AdminAttendanceSummary | null; rows: AdminAttendance[] }> {
  const session = readSession()
  if (!session?.token) throw new Error('Sign in again to load attendance.')
  const rows: AdminAttendance[] = []
  let summary: AdminAttendanceSummary | null = null
  let page = 1
  let lastPage = 1
  while (page <= lastPage) {
    const response = await fetch(`${APP_CONFIG.api.baseUrl}${APP_CONFIG.api.endpoints.attendance.admin}?page=${page}`, {
      headers: { Accept: 'application/json', Authorization: `Bearer ${session.token}` },
    })
    if (!response.ok) throw new Error(await readError(response, 'Attendance records could not be loaded.'))
    const body = (await response.json()) as {
      summary?: AdminAttendanceSummary
      attendances?: { data?: AdminAttendance[]; meta?: { last_page?: number } }
    }
    summary = body.summary ?? summary
    rows.push(...(body.attendances?.data ?? []))
    lastPage = body.attendances?.meta?.last_page ?? 1
    page += 1
  }
  return { summary, rows }
}

export async function exportAttendanceReport(input: { search?: string; employeeId?: string; departmentId?: number; dateFrom?: string; dateTo?: string; status?: number }) {
  const session = readSession()
  if (!session?.token) throw new Error('Sign in again to export the report.')
  const payload: Record<string, string | number> = { office_id: 1 }
  if (input.search) payload.search = input.search
  if (input.employeeId) payload.employee_id = input.employeeId
  if (input.departmentId) payload.department_id = input.departmentId
  if (input.dateFrom) payload.date_from = input.dateFrom
  if (input.dateTo) payload.date_to = input.dateTo
  if (input.status) payload.status = input.status
  const response = await fetch(`${APP_CONFIG.api.baseUrl}${APP_CONFIG.api.endpoints.attendance.reports}`, {
    method: 'POST',
    headers: {
      Accept: 'application/json',
      'Content-Type': 'application/json',
      Authorization: `Bearer ${session.token}`,
    },
    body: JSON.stringify(payload),
  })
  if (!response.ok) throw new Error(await readError(response, 'The report could not be exported.'))
  const body = (await response.json().catch(() => null)) as {
    message?: string
    data?: { url?: string; filename?: string }
  } | null
  const url = body?.data?.url
  if (!url) throw new Error(body?.message || 'The report response did not include a download link.')
  const link = document.createElement('a')
  link.href = url
  link.download = body?.data?.filename ?? `Attendify_Attendance_Report_${new Date().toISOString().split('T')[0]}.csv`
  document.body.appendChild(link)
  link.click()
  link.remove()
}

export interface ClockedInEmployee {
  id: string
  name: string
  department: string
  checkIn: string | null
}

export async function fetchClockedInEmployees(): Promise<ClockedInEmployee[]> {
  const { rows } = await fetchAdminAttendances()
  const seen = new Set<string>()
  const result: ClockedInEmployee[] = []
  for (const row of rows) {
    if (!row.check_in_at || row.check_out_at) continue
    const employeeRef = row.employee?.employee_code ?? row.employee?.employee_id ?? row.employee?.name ?? row.id
    const key = String(employeeRef)
    if (seen.has(key)) continue
    seen.add(key)
    result.push({
      id: key,
      name: row.employee?.name ?? '—',
      department: row.employee?.department ?? String(row.employee?.department_id ?? ''),
      checkIn: row.check_in_at,
    })
  }
  return result
}
