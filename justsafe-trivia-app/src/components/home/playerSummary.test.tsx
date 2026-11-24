import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'
import { homeSummary } from '@/account/homeSummary'
import {
  PlayerIdentityView,
  PlayerLastGameView,
  PlayerStatisticsView,
} from '@/components/home/PlayerSummary'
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

const stats = (trivia: [number, number], quiz: number): Statistics => ({
  trivia: { ...EMPTY_STATISTICS.trivia, gamesPlayed: trivia[0], gamesWon: trivia[1] },
  quiz: { ...EMPTY_STATISTICS.quiz, gamesPlayed: quiz },
})

const account: Account = {
  email: 'maria@example.org',
  emailVerified: true,
  profile: { displayName: 'María', country: '', birthYear: null, photoUrl: null },
}

const guestLocal = { nickname: '', statistics: EMPTY_STATISTICS, games: [] }
const unavailable = { status: 'unavailable' } as const

describe('Home player summary: what it says', () => {
  it('a new guest: no name, the device statistics, no last game', () => {
    const summary = homeSummary({ account: { status: 'guest' }, local: guestLocal, accountStatistics: unavailable })
    expect(summary).toMatchObject({ kind: 'guest', name: null, lastGame: null })
    expect(summary.statistics).toBe(EMPTY_STATISTICS)
  })

  it('a guest with games: the nickname and only the last game', () => {
    const local = { nickname: ' Rixitos ', statistics: stats([2, 1], 3), games: ['a', 'b', 'c'].map(quizGame) }
    const summary = homeSummary({ account: { status: 'guest' }, local, accountStatistics: unavailable })
    expect(summary.name).toBe('Rixitos')
    expect(summary.lastGame?.id).toBe('a')
    expect(summary.statistics).toBe(local.statistics)
  })

  it("signed in: the account's statistics (as in the Profile); loading: none yet; unavailable: the device's", () => {
    const local = { nickname: '', statistics: stats([1, 1], 0), games: [quizGame('x')] }
    const fromAccount = stats([4, 2], 1)
    const ready = homeSummary({
      account: { status: 'authenticated', account },
      local,
      accountStatistics: { status: 'ready', statistics: fromAccount },
    })
    expect(ready).toMatchObject({ kind: 'account', name: 'María', statistics: fromAccount })
    expect(ready.lastGame?.id).toBe('x')
    const loading = homeSummary({
      account: { status: 'authenticated', account: { ...account, profile: { ...account.profile, displayName: '' } } },
      local,
      accountStatistics: { status: 'loading' },
    })
    expect(loading).toMatchObject({ name: 'maria@example.org', statistics: null })
    const offline = homeSummary({ account: { status: 'authenticated', account }, local, accountStatistics: unavailable })
    expect(offline.statistics).toBe(local.statistics)
  })
})

describe('Home player summary: how it reads', () => {
  const noop = () => {}
  const guest = homeSummary({
    account: { status: 'guest' },
    local: { nickname: '', statistics: stats([22, 21], 24), games: [quizGame('q')] },
    accountStatistics: unavailable,
  })

  it('who is playing is one button to the Profile ("Guest"), with the way into an account beside it', () => {
    const html = renderToStaticMarkup(<PlayerIdentityView summary={guest} onOpenProfile={noop} onSignIn={noop} />)
    expect(html.match(/<button/g)).toHaveLength(2)
    expect(html).toContain('<span class="sr-only">Open profile: </span>')
    expect(html).toContain('>Guest</span>')
    expect(html).not.toMatch(/on this device/i)
    expect(html).toContain('Sign in or create an account')
    // No account behind a guest: a person icon, not an initial (nor a photo).
    expect(html).not.toMatch(/>G<\/span>/)
  })

  it('signed in: the name, "Email not verified" only while it is not, no Sign in', () => {
    const unverified = homeSummary({
      account: { status: 'authenticated', account: { ...account, emailVerified: false } },
      local: guestLocal,
      accountStatistics: { status: 'loading' },
    })
    const html = renderToStaticMarkup(<PlayerIdentityView summary={unverified} onOpenProfile={noop} onSignIn={noop} />)
    expect(html).toContain('María')
    expect(html).toContain('Email not verified')
    expect(html.match(/<button/g)).toHaveLength(1)
    const verified = homeSummary({
      account: { status: 'authenticated', account },
      local: guestLocal,
      accountStatistics: { status: 'loading' },
    })
    const verifiedHtml = renderToStaticMarkup(<PlayerIdentityView summary={verified} onOpenProfile={noop} onSignIn={noop} />)
    expect(verifiedHtml).not.toContain('Email not verified')
    // The account's state, secondary, under the name.
    expect(verifiedHtml).toContain('Signed in')
  })

  it("statistics and categories: one button together; the Profile's games (the Quiz has no winner), correct answers by category", () => {
    const withCategories = homeSummary({
      account: { status: 'guest' },
      local: {
        nickname: '',
        statistics: {
          trivia: { ...stats([22, 21], 0).trivia, correctByCategory: { 'climate-science': 7, disinformation: 2 } },
          quiz: { ...stats([0, 0], 24).quiz, correctByCategory: { 'climate-science': 3 } },
        },
        games: [],
      },
      accountStatistics: unavailable,
    })
    const html = renderToStaticMarkup(<PlayerStatisticsView summary={withCategories} onOpenProfile={noop} />)
    expect(html.match(/<button/g)).toHaveLength(1)
    expect(html).toContain('Your statistics')
    expect(html).toMatch(/>Trivia<.*>22<\/span> played.*>21<\/span> won/)
    expect(html).toMatch(/>Quiz<.*>24<\/span> played/)
    expect(html.match(/ won/g)).toHaveLength(1)
    expect(html).not.toMatch(/On this device|All games|View last|<ul/)
    // Trivia, the Quiz and the categories are parts of that one target, never targets of
    // their own.
    expect(html).not.toMatch(/<a |role="button"|tabindex/i)
    expect(html).toContain('Correct answers by category')
    // One arrow, beside "Your statistics"; none beside the categories' heading.
    expect(html.match(/lucide-chevron-right/g)).toHaveLength(1)
    expect(html.indexOf('lucide-chevron-right')).toBeLessThan(html.indexOf('Correct answers by category'))
    // Trivia and Quiz together, every category named (for screen readers), 0 where none.
    expect(html).toMatch(/>Climate Science<\/span><span[^>]*>10<\/span>/)
    expect(html).toMatch(/>Extreme Weather<\/span><span[^>]*>0<\/span>/)
    expect(html).toMatch(/>Climate Justice<\/span><span[^>]*>0<\/span>/)
    expect(html).toMatch(/>Disinformation<\/span><span[^>]*>2<\/span>/)
  })

  it('last game: one button to that game, and the last 10 games beside it when there are more', () => {
    const html = renderToStaticMarkup(<PlayerLastGameView summary={guest} onOpenGame={noop} onOpenRecent={noop} />)
    expect(html.match(/<button/g)).toHaveLength(1)
    expect(html).toContain('Last game')
    expect(html).toContain('Quiz')
    expect(html).not.toContain('View last 10 games')
    const several = homeSummary({
      account: { status: 'guest' },
      local: { nickname: '', statistics: EMPTY_STATISTICS, games: ['a', 'b', 'c'].map(quizGame) },
      accountStatistics: unavailable,
    })
    const more = renderToStaticMarkup(<PlayerLastGameView summary={several} onOpenGame={noop} onOpenRecent={noop} />)
    expect(more.match(/<button/g)).toHaveLength(2)
    expect(more).toContain('View last 10 games')
    const empty = homeSummary({ account: { status: 'guest' }, local: guestLocal, accountStatistics: unavailable })
    const none = renderToStaticMarkup(<PlayerLastGameView summary={empty} onOpenGame={noop} onOpenRecent={noop} />)
    expect(none).not.toContain('<button')
    expect(none).toContain('No games yet.')
  })
})
