// The backend API (Django REST Framework, see backend/). The game never depends on it:
// Trivia and Quiz run entirely in the browser, for guests and with the backend stopped.
// This is the one place that knows where the API is and how to talk to it; the account
// features (src/account, src/services/accountApi.ts) call it through here.
//
// VITE_API_BASE_URL sets the API's address; by default '/api' on the same origin. In
// development, the Vite server forwards /api to the backend (BACKEND_URL in
// vite.config.ts), so the browser needs no cross-origin access and the session cookie
// works as on any same-origin site.

const DEFAULT_API_BASE_URL = '/api'

export function apiBaseUrl(configured: string | undefined = import.meta.env.VITE_API_BASE_URL): string {
  const base = configured?.trim() || DEFAULT_API_BASE_URL
  return base.replace(/\/+$/, '')
}

// "/health/" → "/api/health/" (or the configured base).
export const apiUrl = (path: string, base = apiBaseUrl()) => `${base}/${path.replace(/^\/+/, '')}`

// 'unavailable': the backend could not be reached or failed (network, 5xx, not the API).
// 'rejected': the backend answered and refused the request (4xx), with its reasons.
export type ApiErrorKind = 'unavailable' | 'rejected'

export class ApiError extends Error {
  // The HTTP status, when the backend answered.
  readonly status?: number
  readonly kind: ApiErrorKind
  // The backend's reasons per field ("email", "password", "non_field_errors", "detail").
  readonly fields: Record<string, string[]>

  constructor(message: string, status?: number, kind?: ApiErrorKind, fields: Record<string, string[]> = {}) {
    super(message)
    this.name = 'ApiError'
    this.status = status
    this.kind = kind ?? (status !== undefined && status < 500 ? 'rejected' : 'unavailable')
    this.fields = fields
  }
}

// Django's CSRF cookie (set by GET /api/auth/session/), sent back as X-CSRFToken on
// every request that changes something.
export function readCookie(name: string, cookies = typeof document === 'undefined' ? '' : document.cookie) {
  const entry = cookies.split('; ').find((c) => c.startsWith(`${name}=`))
  return entry ? decodeURIComponent(entry.slice(name.length + 1)) : undefined
}

type Method = 'GET' | 'POST' | 'PATCH' | 'PUT' | 'DELETE'

type RequestOptions = {
  // JSON, or FormData for a file upload.
  body?: unknown
  signal?: AbortSignal
  base?: string
  fetchImpl?: typeof fetch
  csrfToken?: () => string | undefined
}

// A JSON request to the API. Resolves with the JSON body (undefined for 204). Throws
// ApiError: 'unavailable' when the backend cannot be reached or fails, 'rejected' with
// the reasons when it refuses.
export async function apiRequest<T>(
  method: Method,
  path: string,
  {
    body,
    signal,
    base,
    fetchImpl = (...args) => fetch(...args),
    csrfToken = () => readCookie('csrftoken'),
  }: RequestOptions = {},
): Promise<T> {
  const headers: Record<string, string> = { Accept: 'application/json' }
  const isForm = typeof FormData !== 'undefined' && body instanceof FormData
  if (body !== undefined && !isForm) headers['Content-Type'] = 'application/json'
  if (method !== 'GET') {
    const token = csrfToken()
    if (token) headers['X-CSRFToken'] = token
  }

  let response: Response
  try {
    response = await fetchImpl(apiUrl(path, base), {
      method,
      headers,
      body: body === undefined ? undefined : isForm ? (body as FormData) : JSON.stringify(body),
      credentials: 'same-origin',
      signal,
    })
  } catch (error) {
    throw new ApiError(
      error instanceof Error ? error.message : 'The backend could not be reached.',
      undefined,
      'unavailable',
    )
  }

  if (response.status === 204) return undefined as T
  let data: unknown
  try {
    data = await response.json()
  } catch {
    // Not the API (e.g. the development server answering for a stopped backend).
    throw new ApiError('The backend did not answer with JSON.', response.status, 'unavailable')
  }
  if (!response.ok) {
    throw new ApiError(`The backend answered ${response.status}.`, response.status, undefined, reasonsOf(data))
  }
  return data as T
}

// GET a JSON resource (see apiRequest).
export const apiGet = <T>(path: string, options: Omit<RequestOptions, 'body'> = {}) =>
  apiRequest<T>('GET', path, options)

// DRF errors: {"field": ["message", …]} or {"detail": "message"}.
function reasonsOf(data: unknown): Record<string, string[]> {
  if (!data || typeof data !== 'object') return {}
  const reasons: Record<string, string[]> = {}
  for (const [field, value] of Object.entries(data as Record<string, unknown>)) {
    const messages = (Array.isArray(value) ? value : [value]).filter((m): m is string => typeof m === 'string')
    if (messages.length > 0) reasons[field] = messages
  }
  return reasons
}
