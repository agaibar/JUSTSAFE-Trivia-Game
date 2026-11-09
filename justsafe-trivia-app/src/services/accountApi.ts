// The account endpoints (backend/README.md). Converts between the API's JSON and the
// frontend types; every call goes through apiClient (same origin, session cookie, CSRF).
import { apiGet, apiRequest } from '@/services/apiClient'
import type { Account, FinishedGame, Profile, SavedGame, StatBreakdown, Statistics } from '@/types/account'

type ProfileJson = { display_name: string; country: string; birth_year: number | null; photo_url: string | null }
type AccountJson = { email: string; email_verified: boolean; profile: ProfileJson }

export const toProfile = (p: ProfileJson): Profile => ({
  displayName: p.display_name,
  country: p.country,
  birthYear: p.birth_year,
  photoUrl: p.photo_url,
})

const toAccount = (a: AccountJson): Account => ({
  email: a.email,
  emailVerified: a.email_verified,
  profile: toProfile(a.profile),
})

// Who is signed in (null: nobody). Also gives the browser the CSRF cookie.
export async function getSession(): Promise<Account | null> {
  const data = await apiGet<{ authenticated: boolean; account: AccountJson | null }>('auth/session/')
  return data.authenticated && data.account ? toAccount(data.account) : null
}

export async function register(input: {
  email: string
  password: string
  displayName: string
  // The person has read the Privacy Notice (required: the backend refuses without it).
  privacyNoticeAccepted: boolean
}): Promise<Account> {
  const body = {
    email: input.email,
    password: input.password,
    display_name: input.displayName,
    privacy_notice_accepted: input.privacyNoticeAccepted,
  }
  return toAccount(await apiRequest<AccountJson>('POST', 'auth/register/', { body }))
}

export async function signIn(input: { email: string; password: string }): Promise<Account> {
  return toAccount(await apiRequest<AccountJson>('POST', 'auth/login/', { body: input }))
}

export const signOut = () => apiRequest<void>('POST', 'auth/logout/')

export const deleteAccount = (password: string) => apiRequest<void>('DELETE', 'account/', { body: { password } })

// --- Email verification and password reset (links from the account emails) ---

export type EmailLink = { uid: string; token: string }

export const verifyEmail = (link: EmailLink) => apiRequest<void>('POST', 'auth/verify-email/', { body: link })

export const resendVerification = () => apiRequest<void>('POST', 'auth/resend-verification/')

// Always the same answer, whether or not the address has an account.
export const requestPasswordReset = (email: string) =>
  apiRequest<void>('POST', 'auth/password-reset/', { body: { email } })

export const resetPassword = (link: EmailLink, newPassword: string) =>
  apiRequest<void>('POST', 'auth/password-reset/confirm/', { body: { ...link, new_password: newPassword } })

export type ProfileChanges = Partial<Pick<Profile, 'displayName' | 'country' | 'birthYear'>>

export async function updateProfile(changes: ProfileChanges): Promise<Profile> {
  const body: Partial<ProfileJson> = {}
  if (changes.displayName !== undefined) body.display_name = changes.displayName
  if (changes.country !== undefined) body.country = changes.country
  if (changes.birthYear !== undefined) body.birth_year = changes.birthYear
  return toProfile(await apiRequest<ProfileJson>('PATCH', 'profile/', { body }))
}

export async function uploadPhoto(file: Blob): Promise<Profile> {
  const body = new FormData()
  body.append('photo', file, file instanceof File ? file.name : 'photo')
  return toProfile(await apiRequest<ProfileJson>('PUT', 'profile/photo/', { body }))
}

export const removePhoto = async (): Promise<Profile> =>
  toProfile(await apiRequest<ProfileJson>('DELETE', 'profile/photo/'))

type BreakdownJson = {
  games_by_mode: { single: number; one_device: number; multi_device: number }
  answered_by_category: Record<string, number>
  correct_by_category: Record<string, number>
}
type StatsJson = {
  trivia: { games_played: number; games_won: number; questions_answered: number; correct_answers: number } & BreakdownJson
  quiz: { games_played: number; questions_answered: number; correct_answers: number } & BreakdownJson
}

const toBreakdown = (b: BreakdownJson): StatBreakdown => ({
  gamesByMode: { single: b.games_by_mode.single, oneDevice: b.games_by_mode.one_device, multiDevice: b.games_by_mode.multi_device },
  answeredByCategory: b.answered_by_category,
  correctByCategory: b.correct_by_category,
})

export async function getStatistics(): Promise<Statistics> {
  const { trivia, quiz } = await apiGet<StatsJson>('stats/')
  return {
    trivia: {
      gamesPlayed: trivia.games_played,
      gamesWon: trivia.games_won,
      questionsAnswered: trivia.questions_answered,
      correctAnswers: trivia.correct_answers,
      ...toBreakdown(trivia),
    },
    quiz: {
      gamesPlayed: quiz.games_played,
      questionsAnswered: quiz.questions_answered,
      correctAnswers: quiz.correct_answers,
      ...toBreakdown(quiz),
    },
  }
}

type SavedGameJson = {
  id: number
  game_type: SavedGame['gameType']
  play_mode: SavedGame['playMode']
  player_count: number
  finished_at: string
  questions_answered: number
  correct_answers: number
  kit_pieces_completed: number | null
  won: boolean | null
  categories: unknown[]
}

const toSavedGame = (g: SavedGameJson): SavedGame => ({
  id: g.id,
  gameType: g.game_type,
  playMode: g.play_mode,
  playerCount: g.player_count,
  finishedAt: g.finished_at,
  questionsAnswered: g.questions_answered,
  correctAnswers: g.correct_answers,
  kitPiecesCompleted: g.kit_pieces_completed,
  totalPieces: g.categories.length,
  won: g.won,
})

export async function getRecentGames(limit = 5): Promise<SavedGame[]> {
  return (await apiGet<SavedGameJson[]>(`games/?limit=${limit}`)).map(toSavedGame)
}

export async function saveFinishedGame(game: FinishedGame): Promise<SavedGame> {
  const body = {
    client_game_id: game.clientGameId,
    game_type: game.gameType,
    play_mode: game.playMode,
    player_count: game.playerCount,
    difficulty: game.difficulty,
    ...(game.partsPerPiece !== undefined && { parts_per_piece: game.partsPerPiece }),
    ...(game.won !== undefined && { won: game.won }),
    categories: game.categories.map((c) => ({ category_id: c.categoryId, answered: c.answered, correct: c.correct })),
  }
  return toSavedGame(await apiRequest<SavedGameJson>('POST', 'games/', { body }))
}
