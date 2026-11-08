// The wording of the device's profile, its recent games and their questions and answers
// (pure, tested). Same style and date format as the account texts (accountText).
import { formatCount } from '@/account/accountText'
import { recordSummary } from '@/history/gameRecord'
import { MAX_RECORDED_GAMES } from '@/history/localProfile'
import type { GameRecord } from '@/types/gameRecord'

export const LOCAL_PROFILE_INTRO =
  'You can play without an account. This profile is kept on this device only: anyone using this device can see it.'
export const NICKNAME_LABEL = 'Nickname'
export const NICKNAME_HINT = "Optional. Suggested as Player 1's name."
export const SAVE_NICKNAME = 'Save nickname'
export const NICKNAME_SAVED = 'Nickname saved.'
export const DEVICE_STATISTICS_TITLE = 'Your progress on this device'
export const SEE_QUESTIONS = 'Questions and answers'
export const ACCOUNT_SECTION_TITLE = 'Account'
export const ACCOUNT_OFFER = 'With an account, your finished games are also saved to your account.'

// Recent games: the latest one in the Profile, all the games kept (the real limit) in
// their own view.
export const RECENT_GAMES_TITLE = 'Recent games'
export const VIEW_LAST_GAMES = `View last ${MAX_RECORDED_GAMES} games`
export const LAST_GAMES_TITLE = `Last ${MAX_RECORDED_GAMES} games`
export const NO_RECENT_GAMES = 'No games yet. Your finished games will appear here.'
export const BACK_TO_PROFILE = 'Back to Profile'
export const BACK_TO_LAST_GAMES = `Back to last ${MAX_RECORDED_GAMES} games`

// Questions and answers.
export const INCORRECT_ONLY_LABEL = 'Show incorrect answers only'
// Several players: the one clearly ahead (not a ranking; nobody on a tie).
export const MOST_CORRECT_LABEL = 'Most correct answers'
// How the Quiz result's cards open (as Trivia's "Open a category to review its questions.").
export const OPEN_CATEGORY_HINT = 'Open a category to see your questions and answers.'
export const OPEN_PLAYER_HINT = 'Open a player, then a category, to see the questions and answers.'
// On each closed player of a One device result: the row opens.
export const SEE_PLAYER_ANSWERS = 'See questions and answers'
// On each closed category card of the Quiz result (shorter: it shares the colour band).
export const SEE_ANSWERS = 'See answers'
// With several players, instead of "Your answer".
export const CHOSEN_ANSWER_LABEL = 'Answer chosen'
// A session this device ran as its facilitator (it did not play): its tag and its line.
export const FACILITATOR_LABEL = 'Facilitator'
export const FACILITATED_SESSION = 'Session you facilitated'

const DATE = new Intl.DateTimeFormat('en-GB', { day: 'numeric', month: 'short', year: 'numeric' })

const MODES: Record<GameRecord['playMode'], (players: number) => string> = {
  single: () => 'Single Player',
  one_device: (players) => `Multiplayer · One device · ${players} players`,
  multi_device: () => 'Multiplayer · Multiple devices',
}

const playersText = (count: number) => `${formatCount(count)} ${count === 1 ? 'player' : 'players'}`

const questionsText = (answered: number, correct: number) =>
  `${formatCount(answered)} ${answered === 1 ? 'question' : 'questions'} · ${formatCount(correct)} correct`

// One recorded game in a few words: what, when, how it was played, the holder's result.
export function recordLines(record: GameRecord): { title: string; date: string; mode: string; result: string } {
  const { answered, correct, kitPieces, won } = recordSummary(record)
  const date = DATE.format(new Date(record.finishedAt))
  const mode = MODES[record.playMode](record.players.length)
  // Facilitated: nobody's result is "yours"; the players are in its questions and answers.
  if (record.holderId === null) {
    const title = record.gameType === 'quiz' ? 'Quiz' : 'Trivia'
    return { title, date, mode, result: `${FACILITATED_SESSION} · ${playersText(record.players.length)}` }
  }
  const questions = questionsText(answered, correct)
  if (record.gameType === 'quiz' || !kitPieces) return { title: 'Quiz', date, mode, result: questions }
  const kit = won
    ? record.players.length === 1
      ? 'Resilience Kit complete'
      : 'First to complete the Resilience Kit'
    : kitPieces.completed === kitPieces.total
      ? // The four pieces, but someone else answered their final question first.
        `${formatCount(kitPieces.completed)} of ${kitPieces.total} Kit pieces, final question not answered`
      : `${formatCount(kitPieces.completed)} of ${kitPieces.total} Kit pieces`
  return { title: 'Trivia', date, mode, result: `${kit} · ${questions}` }
}

// e.g. "5 questions · 3 correct" (one player's answers in a game).
export const playerResultText = questionsText

// e.g. "2 of 3 correct" (one player's answers in a category).
export const categoryResultText = (correct: number, answered: number) =>
  `${formatCount(correct)} of ${formatCount(answered)} correct`
