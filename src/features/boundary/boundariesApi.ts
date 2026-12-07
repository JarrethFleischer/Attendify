import { APP_CONFIG } from '../../config/constants'
import { readSession } from '../auth/session'

export interface ApiBoundary {
  id: string
  name: string
  lat: number
  lng: number
  radius: number
  status?: string
}

export interface BoundaryInput {
  name: string
  lat: number
  lng: number
  radius: number
}

interface BoundaryPage {
  data?: ApiBoundary[]
  meta?: { current_page?: number; last_page?: number }
}

interface ApiError {
  message?: string
  errors?: Record<string, string[]>
}

function authHeaders(): Record<string, string> {
  const session = readSession()
  if (!session?.token) throw new Error('Sign in again to manage boundaries.')
  return { Accept: 'application/json', Authorization: `Bearer ${session.token}` }
}

async function boundaryError(response: Response, fallback: string) {
  if (response.status === 401) return 'Your session has expired. Sign in again.'
  if (response.status === 403) return 'This account is not allowed to manage boundaries.'
  const data = (await response.json().catch(() => null)) as ApiError | null
  const detail = data?.errors ? Object.values(data.errors).flat().join(' ') : ''
  return detail || data?.message || fallback
}

function unwrapBoundary(raw: unknown): ApiBoundary | null {
  if (!raw || typeof raw !== 'object') return null
  const record = raw as Record<string, unknown>
  if (record.data && typeof record.data === 'object') return record.data as ApiBoundary
  return 'id' in record ? (record as unknown as ApiBoundary) : null
}

export async function fetchBoundaries(): Promise<ApiBoundary[]> {
  const headers = authHeaders()
  const rows: ApiBoundary[] = []
  let page = 1
  let lastPage = 1
  while (page <= lastPage) {
    const response = await fetch(`${APP_CONFIG.api.baseUrl}${APP_CONFIG.api.endpoints.boundaries.list}?page=${page}`, { headers })
    if (!response.ok) throw new Error(await boundaryError(response, 'Boundaries could not be loaded.'))
    const body = (await response.json()) as BoundaryPage
    rows.push(...(body.data ?? []))
    lastPage = body.meta?.last_page ?? 1
    page += 1
  }
  return rows
}

export async function createBoundary(input: BoundaryInput): Promise<ApiBoundary> {
  const response = await fetch(`${APP_CONFIG.api.baseUrl}${APP_CONFIG.api.endpoints.boundaries.create}`, {
    method: 'POST',
    headers: { ...authHeaders(), 'Content-Type': 'application/json' },
    body: JSON.stringify(input),
  })
  if (!response.ok) throw new Error(await boundaryError(response, 'Boundary could not be saved.'))
  const boundary = unwrapBoundary(await response.json().catch(() => null))
  if (!boundary) throw new Error('Boundary was saved but the response could not be read.')
  return boundary
}

export async function updateBoundary(id: string, input: BoundaryInput): Promise<ApiBoundary> {
  const response = await fetch(`${APP_CONFIG.api.baseUrl}${APP_CONFIG.api.endpoints.boundaries.update(id)}`, {
    method: 'PUT',
    headers: { ...authHeaders(), 'Content-Type': 'application/json' },
    body: JSON.stringify(input),
  })
  if (!response.ok) throw new Error(await boundaryError(response, 'Boundary could not be updated.'))
  const boundary = unwrapBoundary(await response.json().catch(() => null))
  if (!boundary) throw new Error('Boundary was updated but the response could not be read.')
  return boundary
}
