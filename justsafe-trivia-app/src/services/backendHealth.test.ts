import { describe, expect, it, vi } from 'vitest'
import { ApiError, apiBaseUrl, apiGet, apiUrl } from '@/services/apiClient'
import { checkBackendHealth } from '@/services/backendHealth'

const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { 'Content-Type': 'application/json' } })

describe('API address', () => {
  it('defaults to /api on the same origin', () => {
    expect(apiBaseUrl(undefined)).toBe('/api')
    expect(apiBaseUrl('  ')).toBe('/api')
  })

  it('uses the configured address, without a trailing slash', () => {
    expect(apiBaseUrl('http://localhost:8000/api/')).toBe('http://localhost:8000/api')
  })

  it('joins a path to the base', () => {
    expect(apiUrl('health/', '/api')).toBe('/api/health/')
    expect(apiUrl('/health/', 'http://localhost:8000/api')).toBe('http://localhost:8000/api/health/')
  })
})

describe('apiGet', () => {
  it('returns the JSON body', async () => {
    const fetchImpl = vi.fn(async () => json({ status: 'ok' }))
    await expect(apiGet('health/', { base: '/api', fetchImpl })).resolves.toEqual({ status: 'ok' })
    expect(fetchImpl).toHaveBeenCalledWith(
      '/api/health/',
      expect.objectContaining({ headers: { Accept: 'application/json' } }),
    )
  })

  it('throws an ApiError with the status on an error answer', async () => {
    const fetchImpl = vi.fn(async () => json({ status: 'error' }, 503))
    await expect(apiGet('health/', { fetchImpl })).rejects.toMatchObject({ name: 'ApiError', status: 503 })
  })

  it('throws an ApiError when the backend cannot be reached', async () => {
    const fetchImpl = vi.fn(async () => {
      throw new TypeError('Failed to fetch')
    })
    await expect(apiGet('health/', { fetchImpl })).rejects.toBeInstanceOf(ApiError)
  })
})

describe('backend health', () => {
  it('is ok when the backend says so', async () => {
    await expect(checkBackendHealth({ fetchImpl: async () => json({ status: 'ok', database: 'ok' }) })).resolves.toBe(
      'ok',
    )
  })

  it('is unavailable — never an error — when the backend is down, failing or not the API', async () => {
    const down = async () => {
      throw new TypeError('Failed to fetch')
    }
    await expect(checkBackendHealth({ fetchImpl: down })).resolves.toBe('unavailable')
    await expect(checkBackendHealth({ fetchImpl: async () => json({ status: 'error' }, 503) })).resolves.toBe(
      'unavailable',
    )
    await expect(
      checkBackendHealth({ fetchImpl: async () => new Response('<!doctype html>', { status: 200 }) }),
    ).resolves.toBe('unavailable')
  })

  it('gives up after the timeout', async () => {
    const hang: typeof fetch = (_url, init) =>
      new Promise((_resolve, reject) => init?.signal?.addEventListener('abort', () => reject(new Error('aborted'))))
    await expect(checkBackendHealth({ timeoutMs: 10, fetchImpl: hang })).resolves.toBe('unavailable')
  })
})
