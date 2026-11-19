import type { AccountState } from '@/account/accountState'
import type { AccountStatisticsState } from '@/account/useAccountStatistics'
import type { Statistics } from '@/types/account'
import type { GameRecord } from '@/types/gameRecord'

// What Home says about the player, from data that already exists (nothing new is
// counted or stored here):
// - who is playing: the account's display name or email, or the device's nickname;
// - statistics: the Profile's own — a signed-in account's (backend, every device the
//   account played on); without an account, or while the account's are unavailable, the
//   ones kept on this device;
// - the last game: always this device's (only it keeps its questions and answers).
// Home shows a summary of these; the Profile has every figure, its breakdowns and the
// last games.
export type HomeSummary = {
  kind: 'checking' | 'guest' | 'unavailable' | 'account'
  // Null: a guest without a nickname.
  name: string | null
  emailVerified: boolean
  // Null while a signed-in account's statistics are loading.
  statistics: Statistics | null
  lastGame: GameRecord | null
  // How many games this device keeps (the Profile's last games).
  gamesKept: number
}

type SummaryInput = {
  account: AccountState
  local: { nickname: string; statistics: Statistics; games: readonly GameRecord[] }
  accountStatistics: AccountStatisticsState
}

export function homeSummary({ account, local, accountStatistics }: SummaryInput): HomeSummary {
  const lastGame = local.games[0] ?? null
  const gamesKept = local.games.length
  if (account.status === 'authenticated') {
    const { email, emailVerified, profile } = account.account
    const name = profile.displayName || email
    const statistics =
      accountStatistics.status === 'ready'
        ? accountStatistics.statistics
        : accountStatistics.status === 'loading'
          ? null
          : local.statistics
    return { kind: 'account', name, emailVerified, statistics, lastGame, gamesKept }
  }
  const nickname = local.nickname.trim() || null
  return { kind: account.status, name: nickname, emailVerified: false, statistics: local.statistics, lastGame, gamesKept }
}
