// The backend API (Django REST Framework, see backend/). Nothing in the game depends on
// it yet: Trivia and Quiz run entirely in the browser, with or without a backend. This is
// the one place that knows where the API is, so later features (accounts, saved games)
// call it through here.
//
// VITE_API_BASE_URL sets the API's address; by default '/api' on the same origin. In
// development, the Vite server forwards /api to the backend (BACKEND_URL in
// vite.config.ts), so the browser needs no cross-origin access.

const DEFAULT_API_BASE_URL = '/api'

export function apiBaseUrl(configured: string | undefined = import.meta.env.VITE_API_BASE_URL): string {
  const base = configured?.trim() || DEFAULT_API_BASE_URL
  return base.replace(/\/+$/, '')
}

// "/health/" → "/api/health/" (or the configured base).
export const apiUrl = (path: string, base = apiBaseUrl()) => `${base}/${path.replace(/^\/+/, '')}`

export class ApiError extends Error {
  // The HTTP status, when the backend answered.
  readonly status?: number

  constructor(message: string, status?: number) {
    super(message)
    this.name = 'ApiError'
    this.status = status
  }
}

type GetOptions = { signal?: AbortSignal; base?: string; fetchImpl?: typeof fetch }

// GET a JSON resource. Throws ApiError when the backend cannot be reached, answers with an
// error status, or does not answer with JSON.
export async function apiGet<T>(path: string, { signal, base, fetchImpl = fetch }: GetOptions = {}): Promise<T> {
  let response: Response
  try {
    response = await fetchImpl(apiUrl(path, base), { headers: { Accept: 'application/json' }, signal })
  } catch (error) {
    throw new ApiError(error instanceof Error ? error.message : 'The backend could not be reached.')
  }
  if (!response.ok) throw new ApiError(`The backend answered ${response.status}.`, response.status)
  try {
    return (await response.json()) as T
  } catch {
    throw new ApiError('The backend did not answer with JSON.', response.status)
  }
}
