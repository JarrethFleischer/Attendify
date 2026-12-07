import { APP_CONFIG } from '../../config/constants'
import { readSession } from '../auth/session'
import type { ApiEmployee } from '../leave/employeesApi'

export interface ApiOffice {
  id: number
  name: string
  address: string | null
  lat: number
  lng: number
  radius: number
  work_start_time: string | null
  work_end_time: string | null
  status?: string
}

export interface OfficeInput {
  name: string
  address: string
  lat: number
  lng: number
  radius: number
  workStartTime: string
  workEndTime: string
}

interface OfficePage {
  data?: ApiOffice[]
  meta?: { current_page?: number; last_page?: number }
}

interface ApiError {
  message?: string
  errors?: Record<string, string[]>
}

function authHeaders(): Record<string, string> {
  const session = readSession()
  if (!session?.token) throw new Error('Sign in again to manage offices.')
  return { Accept: 'application/json', Authorization: `Bearer ${session.token}` }
}

async function officeError(response: Response, fallback: string) {
  if (response.status === 401) return 'Your session has expired. Sign in again.'
  if (response.status === 403) return 'This account is not allowed to manage offices.'
  const data = (await response.json().catch(() => null)) as ApiError | null
  const detail = data?.errors ? Object.values(data.errors).flat().join(' ') : ''
  return detail || data?.message || fallback
}

function toPayload(input: OfficeInput) {
  return {
    name: input.name,
    address: input.address,
    lat: input.lat,
    lng: input.lng,
    radius: input.radius,
    work_start_time: input.workStartTime,
    work_end_time: input.workEndTime,
  }
}

function unwrapOffice(raw: unknown): ApiOffice | null {
  if (!raw || typeof raw !== 'object') return null
  const record = raw as Record<string, unknown>
  if (record.data && typeof record.data === 'object') return record.data as ApiOffice
  return 'id' in record ? (record as unknown as ApiOffice) : null
}

export async function fetchOffices(): Promise<ApiOffice[]> {
  const headers = authHeaders()
  const rows: ApiOffice[] = []
  let page = 1
  let lastPage = 1
  while (page <= lastPage) {
    const response = await fetch(`${APP_CONFIG.api.baseUrl}${APP_CONFIG.api.endpoints.offices.list}?page=${page}`, { headers })
    if (!response.ok) throw new Error(await officeError(response, 'Offices could not be loaded.'))
    const body = (await response.json()) as OfficePage
    rows.push(...(body.data ?? []))
    lastPage = body.meta?.last_page ?? 1
    page += 1
  }
  return rows
}

export async function fetchOffice(id: number): Promise<ApiOffice> {
  const response = await fetch(`${APP_CONFIG.api.baseUrl}${APP_CONFIG.api.endpoints.offices.get(id)}`, {
    headers: authHeaders(),
  })
  if (!response.ok) throw new Error(await officeError(response, 'Office could not be loaded.'))
  const office = unwrapOffice(await response.json().catch(() => null))
  if (!office) throw new Error('Office could not be loaded.')
  return office
}

export async function createOffice(input: OfficeInput): Promise<ApiOffice> {
  const response = await fetch(`${APP_CONFIG.api.baseUrl}${APP_CONFIG.api.endpoints.offices.create}`, {
    method: 'POST',
    headers: { ...authHeaders(), 'Content-Type': 'application/json' },
    body: JSON.stringify(toPayload(input)),
  })
  if (!response.ok) throw new Error(await officeError(response, 'Office could not be created.'))
  const office = unwrapOffice(await response.json().catch(() => null))
  if (!office) throw new Error('Office was created but the response could not be read.')
  return office
}

export async function updateOffice(id: number, input: OfficeInput): Promise<ApiOffice> {
  const response = await fetch(`${APP_CONFIG.api.baseUrl}${APP_CONFIG.api.endpoints.offices.update(id)}`, {
    method: 'PUT',
    headers: { ...authHeaders(), 'Content-Type': 'application/json' },
    body: JSON.stringify(toPayload(input)),
  })
  if (!response.ok) throw new Error(await officeError(response, 'Office could not be updated.'))
  const office = unwrapOffice(await response.json().catch(() => null))
  if (!office) throw new Error('Office was updated but the response could not be read.')
  return office
}

export async function deleteOffice(id: number): Promise<void> {
  const response = await fetch(`${APP_CONFIG.api.baseUrl}${APP_CONFIG.api.endpoints.offices.delete(id)}`, {
    method: 'DELETE',
    headers: authHeaders(),
  })
  if (!response.ok) throw new Error(await officeError(response, 'Office could not be deleted.'))
}

export async function fetchOfficeEmployees(): Promise<ApiEmployee[]> {
  const response = await fetch(`${APP_CONFIG.api.baseUrl}${APP_CONFIG.api.endpoints.offices.employees}`, {
    headers: authHeaders(),
  })
  if (!response.ok) throw new Error(await officeError(response, 'Office employees could not be loaded.'))
  const body = (await response.json()) as { data?: ApiEmployee[] }
  return body.data ?? []
}
