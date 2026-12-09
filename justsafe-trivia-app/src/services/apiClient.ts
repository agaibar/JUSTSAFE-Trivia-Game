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

// Django's CSRF token, sent back as X-CSRFToken on every request that changes something.
// The API gives it in its own X-CSRFToken response header (the session check, signing in,
// registering, signing out: backend/accounts/views.py) and it is kept here, in memory. It
// is never read from the cookie: on a shared host another application may set a CSRF
// cookie too, and the first one found was not always Django's (2026-12-09).
export const CSRF_HEADER = 'X-CSRFToken'
let currentCsrfToken: string | undefined

export const csrfToken = () => currentCsrfToken

export function rememberCsrfToken(token: string | null | undefined) {
  if (token) currentCsrfToken = token
}

// Tests only: a fresh start.
export function forgetCsrfToken() {
  currentCsrfToken = undefined
}

// The backend's refusal for a missing or outdated CSRF token (Django REST Framework:
// 403 {"detail": "CSRF Failed: …"}).
export const isCsrfFailure = (error: unknown) =>
  error instanceof ApiError && error.status === 403 && (error.fields.detail ?? []).some((m) => m.startsWith('CSRF Failed'))

const SESSION_PATH = 'auth/session/'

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
// the reasons when it refuses. A change refused for its CSRF token (an outdated one, or
// none yet) asks the session check for the current token and is sent once more.
export async function apiRequest<T>(method: Method, path: string, options: RequestOptions = {}): Promise<T> {
  try {
    return await send<T>(method, path, options)
  } catch (error) {
    if (method === 'GET' || options.csrfToken || !isCsrfFailure(error)) throw error
    await send<unknown>('GET', SESSION_PATH, { base: options.base, signal: options.signal, fetchImpl: options.fetchImpl })
    return send<T>(method, path, options)
  }
}

async function send<T>(
  method: Method,
  path: string,
  { body, signal, base, fetchImpl = (...args) => fetch(...args), csrfToken: token = csrfToken }: RequestOptions,
): Promise<T> {
  const headers: Record<string, string> = { Accept: 'application/json' }
  const isForm = typeof FormData !== 'undefined' && body instanceof FormData
  if (body !== undefined && !isForm) headers['Content-Type'] = 'application/json'
  if (method !== 'GET') {
    const value = token()
    if (value) headers[CSRF_HEADER] = value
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

  // The current CSRF token, whenever the API gives it (see CSRF_HEADER).
  rememberCsrfToken(response.headers?.get(CSRF_HEADER))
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
