import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import * as api from '@/services/accountApi'
import { ApiError, csrfToken, forgetCsrfToken, isCsrfFailure, rememberCsrfToken } from '@/services/apiClient'

const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { 'Content-Type': 'application/json' } })

const profileJson = { display_name: 'María', country: 'ES', birth_year: 1990, photo_url: null }
const accountJson = { email: 'maria@example.org', email_verified: false, profile: profileJson }

let fetchMock: ReturnType<typeof vi.fn>

beforeEach(() => {
  fetchMock = vi.fn()
  vi.stubGlobal('fetch', fetchMock)
  // The token the API last gave (X-CSRFToken header). A cookie of the same name from
  // another application is never read.
  forgetCsrfToken()
  rememberCsrfToken('token-123')
  vi.stubGlobal('document', { cookie: 'csrftoken=another-application' })
})

afterEach(() => vi.unstubAllGlobals())

const lastCall = () => {
  const [url, init] = fetchMock.mock.calls.at(-1) as [string, RequestInit]
  return { url, init, headers: init.headers as Record<string, string> }
}

describe('session', () => {
  it('guest: nobody signed in', async () => {
    fetchMock.mockResolvedValue(json({ authenticated: false, account: null }))
    await expect(api.getSession()).resolves.toBeNull()
    expect(lastCall().url).toBe('/api/auth/session/')
    expect(lastCall().init.credentials).toBe('same-origin')
  })

  it('authenticated: the account in frontend terms', async () => {
    fetchMock.mockResolvedValue(json({ authenticated: true, account: accountJson }))
    await expect(api.getSession()).resolves.toEqual({
      email: 'maria@example.org',
      emailVerified: false,
      profile: { displayName: 'María', country: 'ES', birthYear: 1990, photoUrl: null },
    })
  })

  it('backend unavailable: an ApiError of kind "unavailable", whether down or not the API', async () => {
    fetchMock.mockRejectedValueOnce(new TypeError('Failed to fetch'))
    await expect(api.getSession()).rejects.toMatchObject({ kind: 'unavailable' })
    fetchMock.mockResolvedValueOnce(new Response('Proxy error', { status: 500 }))
    await expect(api.getSession()).rejects.toMatchObject({ kind: 'unavailable' })
    fetchMock.mockResolvedValueOnce(json({ detail: 'x' }, 502))
    await expect(api.getSession()).rejects.toMatchObject({ kind: 'unavailable' })
  })
})

describe('sign in, register, sign out, delete', () => {
  it('register sends the API field names with the CSRF token', async () => {
    fetchMock.mockResolvedValue(json(accountJson, 201))
    const result = await api.register({
      email: 'maria@example.org',
      password: 'a-passphrase',
      displayName: 'María',
      privacyNoticeAccepted: true,
    })
    expect(result.email).toBe('maria@example.org')
    const { url, init, headers } = lastCall()
    expect(url).toBe('/api/auth/register/')
    expect(init.method).toBe('POST')
    expect(headers['X-CSRFToken']).toBe('token-123')
    expect(headers['Content-Type']).toBe('application/json')
    expect(JSON.parse(init.body as string)).toEqual({
      email: 'maria@example.org',
      password: 'a-passphrase',
      display_name: 'María',
      privacy_notice_accepted: true,
    })
  })

  it('a refused sign-in keeps the backend’s reasons', async () => {
    fetchMock.mockResolvedValue(json({ non_field_errors: ['Email or password is incorrect.'] }, 400))
    const error = await api.signIn({ email: 'maria@example.org', password: 'wrong' }).catch((e) => e)
    expect(error).toBeInstanceOf(ApiError)
    expect(error).toMatchObject({ kind: 'rejected', status: 400 })
    expect(error.fields).toEqual({ non_field_errors: ['Email or password is incorrect.'] })
  })

  it('sign out and delete account answer 204 (no body)', async () => {
    fetchMock.mockResolvedValue(new Response(null, { status: 204 }))
    await expect(api.signOut()).resolves.toBeUndefined()
    expect(lastCall().url).toBe('/api/auth/logout/')
    await expect(api.deleteAccount('secret')).resolves.toBeUndefined()
    expect(lastCall().init.method).toBe('DELETE')
    expect(lastCall().url).toBe('/api/account/')
    expect(JSON.parse(lastCall().init.body as string)).toEqual({ password: 'secret' })
  })
})

describe('profile', () => {
  it('sends only the changed fields; empty values clear them', async () => {
    fetchMock.mockResolvedValue(json({ ...profileJson, country: '', birth_year: null }))
    const profile = await api.updateProfile({ country: '', birthYear: null })
    expect(JSON.parse(lastCall().init.body as string)).toEqual({ country: '', birth_year: null })
    expect(lastCall().init.method).toBe('PATCH')
    expect(profile).toMatchObject({ country: '', birthYear: null })
  })

  it('a photo goes as multipart (the browser sets its content type)', async () => {
    fetchMock.mockResolvedValue(json({ ...profileJson, photo_url: '/api/media/profile-photos/a.webp' }))
    const profile = await api.uploadPhoto(new File(['x'], 'me.png', { type: 'image/png' }))
    const { init, headers } = lastCall()
    expect(init.method).toBe('PUT')
    expect(init.body).toBeInstanceOf(FormData)
    expect(headers['Content-Type']).toBeUndefined()
    expect(profile.photoUrl).toBe('/api/media/profile-photos/a.webp')
  })
})

describe('statistics, recent games and saving', () => {
  it('statistics arrive as counts, zero included, with their breakdowns', async () => {
    const breakdown = {
      games_by_mode: { single: 2, one_device: 1, multi_device: 0 },
      answered_by_category: { 'climate-science': 4 },
      correct_by_category: { 'climate-science': 3 },
    }
    fetchMock.mockResolvedValue(
      json({
        trivia: { games_played: 0, games_won: 0, questions_answered: 0, correct_answers: 0, ...breakdown },
        quiz: { games_played: 0, questions_answered: 0, correct_answers: 0, ...breakdown },
      }),
    )
    const mapped = {
      gamesByMode: { single: 2, oneDevice: 1, multiDevice: 0 },
      answeredByCategory: { 'climate-science': 4 },
      correctByCategory: { 'climate-science': 3 },
    }
    await expect(api.getStatistics()).resolves.toEqual({
      trivia: { gamesPlayed: 0, gamesWon: 0, questionsAnswered: 0, correctAnswers: 0, ...mapped },
      quiz: { gamesPlayed: 0, questionsAnswered: 0, correctAnswers: 0, ...mapped },
    })
  })

  it('recent games: at most 5 asked, with the figures the backend derives', async () => {
    fetchMock.mockResolvedValue(
      json([
        {
          id: 7,
          game_type: 'trivia',
          play_mode: 'one_device',
          player_count: 3,
          finished_at: '2026-10-27T10:00:00Z',
          questions_answered: 9,
          correct_answers: 6,
          kit_pieces_completed: 2,
          won: false,
          categories: [{}, {}, {}, {}],
        },
      ]),
    )
    const [game] = await api.getRecentGames()
    expect(lastCall().url).toBe('/api/games/?limit=5')
    expect(game).toMatchObject({ gameType: 'trivia', playMode: 'one_device', won: false, totalPieces: 4 })
  })

  it('a finished game is sent with the API field names and its client id', async () => {
    fetchMock.mockResolvedValue(json({ id: 1, game_type: 'trivia', categories: [] }, 201))
    await api.saveFinishedGame({
      clientGameId: 'id-1',
      gameType: 'trivia',
      playMode: 'single',
      playerCount: 1,
      difficulty: 'basic',
      partsPerPiece: 2,
      categories: [{ categoryId: 'climate-science', answered: 3, correct: 2 }],
    })
    expect(JSON.parse(lastCall().init.body as string)).toEqual({
      client_game_id: 'id-1',
      game_type: 'trivia',
      play_mode: 'single',
      player_count: 1,
      difficulty: 'basic',
      parts_per_piece: 2,
      categories: [{ category_id: 'climate-science', answered: 3, correct: 2 }],
    })
  })

  it('a Quiz is sent without parts per piece', async () => {
    fetchMock.mockResolvedValue(json({ id: 2, game_type: 'quiz', categories: [] }, 201))
    await api.saveFinishedGame({
      clientGameId: 'id-2',
      gameType: 'quiz',
      playMode: 'single',
      playerCount: 1,
      difficulty: 'both',
      categories: [],
    })
    expect(JSON.parse(lastCall().init.body as string)).not.toHaveProperty('parts_per_piece')
  })
})

describe('email verification and password reset', () => {
  const link = { uid: 'MQ', token: 'cd1x2y-0123456789abcdef' }

  it('verifies with the link’s uid and token', async () => {
    fetchMock.mockResolvedValue(json({ email_verified: true }))
    await api.verifyEmail(link)
    expect(lastCall().url).toBe('/api/auth/verify-email/')
    expect(lastCall().headers['X-CSRFToken']).toBe('token-123')
    expect(JSON.parse(lastCall().init.body as string)).toEqual(link)
  })

  it('asks to resend the verification email', async () => {
    fetchMock.mockResolvedValue(new Response(null, { status: 204 }))
    await api.resendVerification()
    expect(lastCall().url).toBe('/api/auth/resend-verification/')
    expect(lastCall().init.method).toBe('POST')
  })

  it('asks for a reset link with the email only', async () => {
    fetchMock.mockResolvedValue(
      json({ detail: 'If an account exists for this email, we have sent you a password reset link.' }),
    )
    await api.requestPasswordReset('maria@example.org')
    expect(lastCall().url).toBe('/api/auth/password-reset/')
    expect(JSON.parse(lastCall().init.body as string)).toEqual({ email: 'maria@example.org' })
  })

  it('sets the new password with the link', async () => {
    fetchMock.mockResolvedValue(new Response(null, { status: 204 }))
    await api.resetPassword(link, 'a-new-passphrase')
    expect(lastCall().url).toBe('/api/auth/password-reset/confirm/')
    expect(JSON.parse(lastCall().init.body as string)).toEqual({ ...link, new_password: 'a-new-passphrase' })
  })

  it('an invalid link is a refusal with its reason (not "unavailable")', async () => {
    fetchMock.mockResolvedValue(json({ non_field_errors: ['This link is not valid any more.'] }, 400))
    await expect(api.verifyEmail(link)).rejects.toMatchObject({ kind: 'rejected', status: 400 })
  })
})

describe('CSRF token', () => {
  const withToken = (response: Response, token: string) => {
    response.headers.set('X-CSRFToken', token)
    return response
  }
  const csrfRefused = () => json({ detail: "CSRF Failed: CSRF token from the 'X-Csrftoken' HTTP header incorrect." }, 403)
  const sessionWith = (token: string) => withToken(json({ authenticated: true, account: accountJson }), token)

  it('keeps the token the API gives and sends it with the next change', async () => {
    fetchMock.mockResolvedValueOnce(withToken(json(accountJson), 'renewed-at-sign-in'))
    await api.signIn({ email: 'maria@example.org', password: 'a-passphrase' })
    expect(csrfToken()).toBe('renewed-at-sign-in')
    fetchMock.mockResolvedValueOnce(new Response(null, { status: 204 }))
    await api.resendVerification()
    expect(lastCall().headers['X-CSRFToken']).toBe('renewed-at-sign-in')
  })

  it('refused for its CSRF token: asks the session for the current one and sends once more', async () => {
    fetchMock
      .mockResolvedValueOnce(csrfRefused())
      .mockResolvedValueOnce(sessionWith('current'))
      .mockResolvedValueOnce(json(profileJson))
    await expect(api.updateProfile({ country: 'PT' })).resolves.toMatchObject({ displayName: 'María' })
    const calls = fetchMock.mock.calls.map(([url, init]) => [(init as RequestInit).method, url])
    expect(calls).toEqual([
      ['PATCH', '/api/profile/'],
      ['GET', '/api/auth/session/'],
      ['PATCH', '/api/profile/'],
    ])
    expect(lastCall().headers['X-CSRFToken']).toBe('current')
    expect(JSON.parse(lastCall().init.body as string)).toEqual({ country: 'PT' })
  })

  it('refused again: the CSRF refusal reaches the caller, never a loop', async () => {
    fetchMock
      .mockResolvedValueOnce(csrfRefused())
      .mockResolvedValueOnce(sessionWith('current'))
      .mockResolvedValueOnce(csrfRefused())
    const failure = await api.signOut().catch((error: unknown) => error)
    expect(isCsrfFailure(failure)).toBe(true)
    expect(fetchMock).toHaveBeenCalledTimes(3)
  })

  it('other refusals are not sent again', async () => {
    fetchMock.mockResolvedValue(json({ detail: 'Authentication credentials were not provided.' }, 403))
    const failure = await api.resendVerification().catch((error: unknown) => error)
    expect(failure).toMatchObject({ kind: 'rejected', status: 403 })
    expect(isCsrfFailure(failure)).toBe(false)
    expect(fetchMock).toHaveBeenCalledTimes(1)
  })
})
