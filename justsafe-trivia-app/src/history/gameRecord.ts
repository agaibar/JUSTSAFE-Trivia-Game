// Building a finished game's record, and reading results back from it. Pure: built from
// the session and the question bank the game already has, so it is tested without React.
import { reviewOf } from '@/history/gameReview'
import type { ModeCounts, StatBreakdown, Statistics } from '@/types/account'
import { GAME_RECORD_VERSION, type GameRecord, type RecordedQuestion } from '@/types/gameRecord'
import type { Category, CategoryId, Question } from '@/types/question'
import type { QuizAnswer, QuizSession } from '@/types/quiz'
import type { RoomSnapshot } from '@/types/room'
import type { TriviaAnswer, TriviaSession } from '@/types/trivia'

type RecordMeta = { id: string; finishedAt: string }

// Each answer with a copy of its question. An answer whose question is not in the bank
// (it cannot happen in a game) is left out rather than recorded without texts.
function recordedQuestions(answers: (QuizAnswer | TriviaAnswer)[], bank: Question[]): RecordedQuestion[] {
  return answers.flatMap((answer) => {
    const question = bank.find((q) => q.id === answer.questionId)
    if (!question) return []
    return [
      {
        questionId: question.id,
        categoryId: answer.categoryId,
        difficulty: question.difficulty,
        prompt: question.prompt,
        options: question.options.map(({ id, text }) => ({ id, text })),
        correctOptionId: question.correctOptionId,
        playerId: answer.playerId,
        selectedOptionId: answer.selectedOptionId,
        isCorrect: answer.isCorrect,
        ...(answer.timedOut ? { timedOut: true as const } : {}),
        ...('final' in answer && answer.final ? { final: true as const } : {}),
        takeaway: question.feedback.takeaway,
      },
    ]
  })
}

const namedCategories = (ids: CategoryId[], categories: Category[]) =>
  ids.map((id) => ({ id, name: categories.find((c) => c.id === id)?.name ?? id }))

const playMode = (players: number) => (players > 1 ? 'one_device' : 'single')

export function triviaRecord(
  session: TriviaSession,
  bank: Question[],
  categories: Category[],
  meta: RecordMeta,
): GameRecord {
  const { players, categoryIds, difficulty, partsPerPiece, timePerQuestion } = session.config
  return {
    version: GAME_RECORD_VERSION,
    ...meta,
    gameType: 'trivia',
    playMode: playMode(players.length),
    difficulty,
    timePerQuestion: timePerQuestion ?? null,
    partsPerPiece,
    players: players.map(({ id, name }) => ({ id, name })),
    holderId: players[0].id,
    categories: namedCategories(categoryIds, categories),
    questions: recordedQuestions(session.answers, bank),
    finalRule: true,
  }
}

export function quizRecord(
  session: QuizSession,
  bank: Question[],
  categories: Category[],
  meta: RecordMeta,
): GameRecord {
  const { players, categoryIds, difficulty, timePerQuestion } = session.config
  return {
    version: GAME_RECORD_VERSION,
    ...meta,
    gameType: 'quiz',
    playMode: playMode(players.length),
    difficulty,
    timePerQuestion: timePerQuestion ?? null,
    players: players.map(({ id, name }) => ({ id, name })),
    holderId: players[0].id,
    categories: namedCategories(categoryIds, categories),
    questions: recordedQuestions(session.answers, bank),
  }
}

// A game played on several devices (Trivia, or the Quiz by turns), as this device records it at the end: every
// player's questions (the server reveals them all once answered), the result of this
// device's player. Null for a device with no seat (the facilitator does not play) or a
// room with no game. The id comes from the room code, so a reload never records it twice.
export function roomRecord(room: RoomSnapshot, you: number, categories: Category[], finishedAt: string): GameRecord | null {
  const { game } = room
  if (!game) return null
  // A player's device keeps its own game; the facilitator's keeps the session it ran.
  const seated = game.players.some((p) => p.id === you)
  const facilitated = !seated && room.players.some((p) => p.id === you && p.role === 'facilitator')
  if (!seated && !facilitated) return null
  const answers: TriviaAnswer[] = game.answers.map((a) => ({
    playerId: String(a.player_id),
    questionId: a.question_id,
    categoryId: a.category_id,
    selectedOptionId: a.selected_option_id,
    isCorrect: a.is_correct,
    ...(a.timed_out ? { timedOut: true as const } : {}),
    ...(a.final ? { final: true as const } : {}),
  }))
  const common = {
    version: GAME_RECORD_VERSION as typeof GAME_RECORD_VERSION,
    id: `room-${room.code}`,
    finishedAt,
    playMode: 'multi_device' as const,
    difficulty: game.difficulty,
    timePerQuestion: game.time_per_question,
    // As the room shows them: equal names told apart ("María (A)").
    players: game.players.map(({ id, name }) => ({
      id: String(id),
      name: room.players.find((p) => p.id === id)?.label ?? name,
    })),
    holderId: seated ? String(you) : null,
    categories: namedCategories(game.category_ids, categories),
    questions: recordedQuestions(answers, game.asked),
  }
  if (game.game_type === 'quiz') return { ...common, gameType: 'quiz' }
  return { ...common, gameType: 'trivia', partsPerPiece: game.parts_per_piece, finalRule: true }
}

// The holder's result: answered and correct; for Trivia, Kit pieces and whether they won
// (their final question answered right — the game ends with it; older records without the
// final question: their four pieces).
export type RecordSummary = {
  answered: number
  correct: number
  kitPieces?: { completed: number; total: number }
  won?: boolean
}

export function recordSummary(record: GameRecord): RecordSummary {
  const categories = reviewOf(record).find((p) => p.isHolder)?.categories ?? []
  const answered = categories.reduce((sum, c) => sum + c.answered, 0)
  const correct = categories.reduce((sum, c) => sum + c.correct, 0)
  if (record.gameType !== 'trivia' || record.partsPerPiece === undefined) return { answered, correct }
  const parts = record.partsPerPiece
  const completed = categories.filter((c) => c.correct >= parts).length
  const won = record.finalRule
    ? record.questions.some((q) => q.playerId === record.holderId && q.final && q.isCorrect)
    : completed === categories.length
  return { answered, correct, kitPieces: { completed, total: categories.length }, won }
}

const NO_BREAKDOWN: Required<StatBreakdown> = {
  gamesByMode: { single: 0, oneDevice: 0, multiDevice: 0 },
  answeredByCategory: {},
  correctByCategory: {},
}

export const EMPTY_STATISTICS: Statistics = {
  trivia: { gamesPlayed: 0, gamesWon: 0, questionsAnswered: 0, correctAnswers: 0, ...NO_BREAKDOWN },
  quiz: { gamesPlayed: 0, questionsAnswered: 0, correctAnswers: 0, ...NO_BREAKDOWN },
}

const MODE_KEYS: Record<GameRecord['playMode'], keyof ModeCounts> = {
  single: 'single',
  one_device: 'oneDevice',
  multi_device: 'multiDevice',
}

// The breakdowns after one more game: its mode, and the holder's questions per category.
// Statistics stored before the breakdowns start from zero (their earlier games stay in
// the totals only).
function withBreakdown(stats: StatBreakdown, record: GameRecord): Required<StatBreakdown> {
  const modes = { ...NO_BREAKDOWN.gamesByMode, ...stats.gamesByMode }
  modes[MODE_KEYS[record.playMode]] += 1
  const answered = { ...stats.answeredByCategory }
  const correct = { ...stats.correctByCategory }
  for (const category of reviewOf(record).find((p) => p.isHolder)?.categories ?? []) {
    if (category.answered) answered[category.id] = (answered[category.id] ?? 0) + category.answered
    if (category.correct) correct[category.id] = (correct[category.id] ?? 0) + category.correct
  }
  return { gamesByMode: modes, answeredByCategory: answered, correctByCategory: correct }
}

// The device's totals after one more finished game (the holder's figures), in the same
// shape as an account's statistics. A facilitated session is not a game played here.
export function withGame(stats: Statistics, record: GameRecord): Statistics {
  if (record.holderId === null) return stats
  const { answered, correct, won } = recordSummary(record)
  if (record.gameType === 'quiz') {
    const quiz = stats.quiz
    return {
      ...stats,
      quiz: {
        gamesPlayed: quiz.gamesPlayed + 1,
        questionsAnswered: quiz.questionsAnswered + answered,
        correctAnswers: quiz.correctAnswers + correct,
        ...withBreakdown(quiz, record),
      },
    }
  }
  const trivia = stats.trivia
  return {
    ...stats,
    trivia: {
      gamesPlayed: trivia.gamesPlayed + 1,
      gamesWon: trivia.gamesWon + (won ? 1 : 0),
      questionsAnswered: trivia.questionsAnswered + answered,
      correctAnswers: trivia.correctAnswers + correct,
      ...withBreakdown(trivia, record),
    },
  }
}
