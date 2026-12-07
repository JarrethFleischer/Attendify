import { APP_CONFIG } from '../config/constants'

export function buildApiUrl(endpoint: string): string {
  return `${APP_CONFIG.api.baseUrl}${endpoint}`
}
