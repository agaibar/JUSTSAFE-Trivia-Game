import type { AccountState } from '@/account/accountState'
import type { AccountStatisticsState } from '@/account/useAccountStatistics'
import type { Statistics } from '@/types/account'
import type { GameRecord } from '@/types/gameRecord'

// What the Home player panel shows, from data that already exists (nothing new is
// counted or stored here):
// - who is playing: the account's display name or email, or the device's nickname;
// - statistics: a signed-in account's own (backend, every device the account played on,
//   as in the Profile); without an account, or while the account's are unavailable, the
//   statistics kept on this device (`source: 'device'`);
// - recent games: always this device's (only they keep their questions and answers).
export type HomeSummary = {
  kind: 'checking' | 'guest' | 'unavailable' | 'account'
  // Null: a guest without a nickname.
  name: string | null
  emailVerified: boolean
  // Null while a signed-in account's statistics are loading.
  figures: HomeFigures | null
  source: 'account' | 'device'
  recent: readonly GameRecord[]
}

// The three figures of the panel. Games won: Trivia only (a Quiz has no winner).
export type HomeFigures = { gamesPlayed: number; triviaWins: number; correctAnswers: number }

export const HOME_RECENT_GAMES = 3

export function homeFigures(stats: Statistics): HomeFigures {
  return {
    gamesPlayed: stats.trivia.gamesPlayed + stats.quiz.gamesPlayed,
    triviaWins: stats.trivia.gamesWon,
    correctAnswers: stats.trivia.correctAnswers + stats.quiz.correctAnswers,
  }
}

type SummaryInput = {
  account: AccountState
  local: { nickname: string; statistics: Statistics; games: readonly GameRecord[] }
  accountStatistics: AccountStatisticsState
}

export function homeSummary({ account, local, accountStatistics }: SummaryInput): HomeSummary {
  const recent = local.games.slice(0, HOME_RECENT_GAMES)
  const device = { figures: homeFigures(local.statistics), source: 'device' as const }
  if (account.status === 'authenticated') {
    const { email, emailVerified, profile } = account.account
    const name = profile.displayName || email
    const stats =
      accountStatistics.status === 'ready'
        ? { figures: homeFigures(accountStatistics.statistics), source: 'account' as const }
        : accountStatistics.status === 'loading'
          ? { figures: null, source: 'account' as const }
          : device
    return { kind: 'account', name, emailVerified, recent, ...stats }
  }
  const nickname = local.nickname.trim() || null
  return { kind: account.status, name: nickname, emailVerified: false, recent, ...device }
}
