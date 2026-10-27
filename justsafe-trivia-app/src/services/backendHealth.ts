// Is the backend available? For development and, later, for features that need it (an
// account, a saved game) to decide whether to offer them. It never throws: an absent or
// broken backend is simply "unavailable", and the game keeps working without it.
import { apiGet } from '@/services/apiClient'

export type BackendHealth = 'ok' | 'unavailable'

type HealthResponse = { status?: unknown }

type CheckOptions = { timeoutMs?: number; base?: string; fetchImpl?: typeof fetch }

export async function checkBackendHealth({
  timeoutMs = 3000,
  base,
  fetchImpl,
}: CheckOptions = {}): Promise<BackendHealth> {
  const controller = new AbortController()
  const timer = setTimeout(() => controller.abort(), timeoutMs)
  try {
    const body = await apiGet<HealthResponse>('health/', { signal: controller.signal, base, fetchImpl })
    return body.status === 'ok' ? 'ok' : 'unavailable'
  } catch {
    return 'unavailable'
  } finally {
    clearTimeout(timer)
  }
}
