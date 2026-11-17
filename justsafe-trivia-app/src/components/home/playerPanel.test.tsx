import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'
import { HOME_RECENT_GAMES, homeSummary } from '@/account/homeSummary'
import { PlayerPanelView } from '@/components/home/PlayerPanel'
import { EMPTY_STATISTICS } from '@/history/gameRecord'
import type { Account, Statistics } from '@/types/account'
import type { GameRecord } from '@/types/gameRecord'

const quizGame = (id: string): GameRecord => ({
  version: 1,
  id,
  finishedAt: '2026-11-06T10:00:00.000Z',
  gameType: 'quiz',
  playMode: 'single',
  difficulty: 'both',
  timePerQuestion: null,
  players: [{ id: 'p1', name: 'Rixitos' }],
  holderId: 'p1',
  categories: [{ id: 'climate-science', name: 'Climate Science' }],
  questions: [],
})

const stats = (trivia: [number, number, number], quiz: [number, number]): Statistics => ({
  trivia: { ...EMPTY_STATISTICS.trivia, gamesPlayed: trivia[0], gamesWon: trivia[1], correctAnswers: trivia[2] },
  quiz: { ...EMPTY_STATISTICS.quiz, gamesPlayed: quiz[0], correctAnswers: quiz[1] },
})

const account: Account = {
  email: 'maria@example.org',
  emailVerified: true,
  profile: { displayName: 'María', country: '', birthYear: null, photoUrl: null },
}

const guestLocal = { nickname: '', statistics: EMPTY_STATISTICS, games: [] }

describe('Home player panel: what it shows', () => {
  it('a new guest: no name, zero figures from this device, no games', () => {
    const summary = homeSummary({
      account: { status: 'guest' },
      local: guestLocal,
      accountStatistics: { status: 'unavailable' },
    })
    expect(summary).toMatchObject({ kind: 'guest', name: null, source: 'device', recent: [] })
    expect(summary.figures).toEqual({ gamesPlayed: 0, triviaWins: 0, correctAnswers: 0 })
  })

  it('a guest with games: the nickname, the device figures, the last games only', () => {
    const games = ['a', 'b', 'c', 'd', 'e'].map(quizGame)
    const summary = homeSummary({
      account: { status: 'guest' },
      local: { nickname: ' Rixitos ', statistics: stats([2, 1, 7], [3, 9]), games },
      accountStatistics: { status: 'unavailable' },
    })
    expect(summary.name).toBe('Rixitos')
    // Played: Trivia + Quiz; wins: Trivia only; correct: both.
    expect(summary.figures).toEqual({ gamesPlayed: 5, triviaWins: 1, correctAnswers: 16 })
    expect(summary.recent.map((g) => g.id)).toEqual(['a', 'b', 'c'])
    expect(summary.recent).toHaveLength(HOME_RECENT_GAMES)
  })

  it("signed in: the account's own figures (as in the Profile), the device's games", () => {
    const summary = homeSummary({
      account: { status: 'authenticated', account },
      local: { nickname: '', statistics: stats([1, 0, 1], [0, 0]), games: [quizGame('x')] },
      accountStatistics: { status: 'ready', statistics: stats([4, 2, 30], [1, 5]) },
    })
    expect(summary).toMatchObject({ kind: 'account', name: 'María', source: 'account' })
    expect(summary.figures).toEqual({ gamesPlayed: 5, triviaWins: 2, correctAnswers: 35 })
    expect(summary.recent.map((g) => g.id)).toEqual(['x'])
  })

  it('signed in, account figures loading: none shown yet; unavailable: this device’s, said so', () => {
    const local = { nickname: '', statistics: stats([1, 1, 3], [0, 0]), games: [] }
    const loading = homeSummary({
      account: { status: 'authenticated', account: { ...account, profile: { ...account.profile, displayName: '' } } },
      local,
      accountStatistics: { status: 'loading' },
    })
    expect(loading.figures).toBeNull()
    expect(loading.name).toBe('maria@example.org')
    const offline = homeSummary({
      account: { status: 'authenticated', account },
      local,
      accountStatistics: { status: 'unavailable' },
    })
    expect(offline).toMatchObject({ source: 'device', figures: { gamesPlayed: 1, triviaWins: 1, correctAnswers: 3 } })
  })
})

describe('Home player panel: how it reads', () => {
  const render = (summary: Parameters<typeof PlayerPanelView>[0]['summary']) =>
    renderToStaticMarkup(<PlayerPanelView summary={summary} onOpenProfile={() => {}} onSignIn={() => {}} />)

  it('a guest: named section, the figures as a list of terms, Open profile and the way in', () => {
    const html = render(
      homeSummary({ account: { status: 'guest' }, local: guestLocal, accountStatistics: { status: 'unavailable' } }),
    )
    expect(html).toMatch(/<section aria-labelledby="home-player"/)
    expect(html).toContain('id="home-player"')
    expect(html).toContain('Guest')
    expect(html).toContain('Playing as a guest')
    expect(html).toMatch(/<dl[^>]*>/)
    expect(html).toMatch(/<dt[^>]*>Games played<\/dt>/)
    expect(html).toContain('Trivia wins')
    expect(html).not.toContain('Games won')
    expect(html).toContain('On this device')
    expect(html).toContain('Open profile')
    expect(html).toContain('Sign in or create an account')
    expect(html).toContain('No games yet.')
  })

  it('signed in: no Sign in offer; figures saved to the account', () => {
    const html = render(
      homeSummary({
        account: { status: 'authenticated', account },
        local: { ...guestLocal, games: [quizGame('q')] },
        accountStatistics: { status: 'ready', statistics: stats([1, 1, 2], [0, 0]) },
      }),
    )
    expect(html).toContain('María')
    expect(html).toContain('Signed in')
    expect(html).toContain('Saved to your account')
    expect(html).not.toContain('Sign in or create an account')
    expect(html).toMatch(/<ul[^>]*><li/)
    expect(html).toContain('Quiz')
  })
})
