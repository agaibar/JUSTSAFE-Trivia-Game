// Trivia on several devices (phase C2): the server runs the game; this turns its snapshot
// into what the shared Trivia screens render (a TriviaSession, and only the questions this
// device may know), plus the deadline to answer. Pure: nothing here decides anything —
// the die, the question, the judgement and the turn all come from the server.
import type { CategoryId, Question } from '@/types/question'
import type { RoomSnapshot } from '@/types/room'
import type { TriviaPhase, TriviaSession } from '@/types/trivia'
import type { QuizSession } from '@/types/quiz'
import { entryColor } from '@/types/quiz'

export type RoomTriviaView = {
  session: TriviaSession
  bank: Question[]
  // This device's player, as the session names players.
  you: string
  // The active player is this device's, connected, and the game is on.
  canAct: boolean
  // When the open question runs out of time (server clock), or null.
  deadlineAt: string | null
  // In an answer's learning state: when the game goes on by itself (server clock), or null
  // (held by the active player, the winning answer, or another phase).
  continueAt: string | null
  // In the learning state: who plays after Continue, as the server will decide it (a
  // player away too long or gone is never named), or null.
  nextPlayerId: string | null
  // While the question is open: the option the active player has chosen but not
  // confirmed, seen on every device (never an answer), or null.
  selectedOptionId: string | null
  // The same for the category after a "Choose" face, until it is confirmed, or null.
  selectedCategoryId: CategoryId | null
  // The players who cannot act now, by session id: connection lost (within the 30 s),
  // away too long (turns skipped) or gone. The others are absent.
  away: Record<string, PlayerAway>
  // The game is over (the room is finished).
  over: boolean
}

export type PlayerAway = 'disconnected' | 'inactive' | 'left'

// The open question has no correct option or learning content: it only needs to be shown.
function openQuestion(question: NonNullable<RoomSnapshot['game']>['question']): Question | null {
  if (!question) return null
  if ('correctOptionId' in question) return question
  return {
    ...question,
    correctOptionId: '',
    feedback: { explanation: '', takeaway: '', resilienceConnection: '' },
  }
}

// `resultsSeen`: this device pressed "See results" after the winning answer. Until then
// it shows that answer's learning state (with its celebration), like One device.
export function triviaViewFrom(room: RoomSnapshot, you: number, resultsSeen: boolean): RoomTriviaView | null {
  const game = room.game
  if (!game || game.game_type === 'quiz') return null
  const label = (id: number, fallback: string) => room.players.find((p) => p.id === id)?.label ?? fallback
  const over = game.phase === 'completed'
  // A game won ends on the winning answer's learning state, then each device goes to the
  // results on its own; a game with nobody left goes straight to the results.
  const phase: TriviaPhase = over && game.winner_id !== null && !resultsSeen ? 'feedback' : game.phase
  const current = openQuestion(game.question)
  const bank = [...game.asked.filter((q) => q.id !== current?.id), ...(current ? [current] : [])]
  const session: TriviaSession = {
    config: {
      // Their colour by the order they entered the room (the server lists them so: the
      // host, then each player as they joined), as in the waiting room.
      players: game.players.map((p, i) => ({ id: String(p.id), name: label(p.id, p.name), color: entryColor(i) })),
      categoryIds: game.category_ids,
      difficulty: game.difficulty,
      partsPerPiece: game.parts_per_piece,
    },
    turnIndex: game.turn_index,
    playerIndex: game.player_index,
    phase,
    turn: game.roll
      ? {
          roll: game.roll,
          ...(game.final ? { final: true as const } : {}),
          ...(game.category_id ? { categoryId: game.category_id } : {}),
          ...(game.question ? { questionId: game.question.id } : {}),
        }
      : undefined,
    answers: game.answers.map((a) => ({
      playerId: String(a.player_id),
      questionId: a.question_id,
      categoryId: a.category_id,
      // Ran out of time: no option was chosen (none is marked).
      selectedOptionId: a.selected_option_id,
      isCorrect: a.is_correct,
      ...(a.timed_out ? { timedOut: true as const } : {}),
      ...(a.final ? { final: true as const } : {}),
    })),
  }
  const self = room.players.find((p) => p.id === you)
  // A player no longer in the room's list has left it.
  const away: Record<string, PlayerAway> = {}
  for (const { id } of game.players) {
    const presence = room.players.find((p) => p.id === id)?.presence ?? 'left'
    if (presence !== 'connected') away[String(id)] = presence
  }
  return {
    session,
    bank,
    you: String(you),
    canAct:
      room.status === 'playing' && !over && game.active_player_id === you && self?.presence === 'connected',
    deadlineAt: game.phase === 'question' ? game.deadline_at : null,
    continueAt: game.phase === 'feedback' && !over ? (game.continue_at ?? null) : null,
    nextPlayerId: game.next_player_id == null ? null : String(game.next_player_id),
    selectedOptionId: game.phase === 'question' ? (game.selected_option_id ?? null) : null,
    selectedCategoryId: game.phase === 'choose' ? (game.selected_category_id ?? null) : null,
    away,
    over,
  }
}

// --- The Quiz by turns (C5) -----------------------------------------------------------

export type RoomQuizView = {
  session: QuizSession
  // The questions this device may know (answered ones, and the open one without its answer).
  bank: Question[]
  // For the result's Kit only: every planned question as its id and category (no content).
  planned: Question[]
  you: string
  canAct: boolean
  deadlineAt: string | null
  continueAt: string | null
  nextPlayerId: string | null
  selectedOptionId: string | null
  away: Record<string, PlayerAway>
  over: boolean
}

// The players who cannot act now, by session id (a player no longer listed has left).
function awayOf(room: RoomSnapshot, ids: number[]): Record<string, PlayerAway> {
  const away: Record<string, PlayerAway> = {}
  for (const id of ids) {
    const presence = room.players.find((p) => p.id === id)?.presence ?? 'left'
    if (presence !== 'connected') away[String(id)] = presence
  }
  return away
}

// The Quiz on several devices: the server's game as the Quiz screens of one device render
// it (a QuizSession). Nothing here decides anything: the questions, the judgement and the
// turns come from the server.
export function quizViewFrom(room: RoomSnapshot, you: number): RoomQuizView | null {
  const game = room.game
  if (!game || game.game_type !== 'quiz') return null
  const label = (id: number, fallback: string) => room.players.find((p) => p.id === id)?.label ?? fallback
  const over = game.phase === 'completed'
  const current = openQuestion(game.question)
  const bank = [...game.asked.filter((q) => q.id !== current?.id), ...(current ? [current] : [])]
  // The Kit's pieces count every planned question by its category: unasked ones (a turn
  // skipped) are known by id and category only.
  const planned = Object.entries(game.plan_categories)
    .filter(([id]) => !bank.some((q) => q.id === id))
    .map(([id, categoryId]) => ({ ...(EMPTY_QUESTION as Question), id, categoryId }))
  const session: QuizSession = {
    config: {
      players: game.players.map((p, i) => ({ id: String(p.id), name: label(p.id, p.name), color: entryColor(i) })),
      questionsPerPlayer: game.questions_per_player as QuizSession['config']['questionsPerPlayer'],
      categoryIds: game.category_ids,
      difficulty: game.difficulty,
      timePerQuestion: game.time_per_question,
      firstPlayerIndex: game.first_player_index,
    },
    questionIdsByPlayer: Object.fromEntries(
      Object.entries(game.question_ids_by_player).map(([id, ids]) => [String(id), ids]),
    ),
    turnIndex: game.turn_index,
    phase: game.phase,
    answers: game.answers.map((a) => ({
      playerId: String(a.player_id),
      questionId: a.question_id,
      categoryId: a.category_id,
      selectedOptionId: a.selected_option_id,
      isCorrect: a.is_correct,
      ...(a.timed_out ? { timedOut: true as const } : {}),
    })),
  }
  const self = room.players.find((p) => p.id === you)
  return {
    session,
    bank,
    planned: [...bank, ...planned],
    you: String(you),
    canAct: room.status === 'playing' && !over && game.active_player_id === you && self?.presence === 'connected',
    deadlineAt: game.phase === 'question' ? game.deadline_at : null,
    continueAt: game.phase === 'feedback' && !over ? (game.continue_at ?? null) : null,
    nextPlayerId: game.next_player_id == null ? null : String(game.next_player_id),
    selectedOptionId: game.phase === 'question' ? (game.selected_option_id ?? null) : null,
    away: awayOf(
      room,
      game.players.map((p) => p.id),
    ),
    over,
  }
}

const EMPTY_QUESTION: Omit<Question, 'id' | 'categoryId'> = {
  difficulty: 'basic',
  prompt: '',
  options: [],
  correctOptionId: '',
  feedback: { explanation: '', takeaway: '', resilienceConnection: '' },
} as unknown as Omit<Question, 'id' | 'categoryId'>

// --- The start: the order of play, drawn by the server ---------------------------------

// The players in the order they play, as the server drew it (the same on every device);
// absent from an older snapshot: the seats from the active player.
export function roomTurnOrder(room: RoomSnapshot): { id: number; name: string }[] {
  const game = room.game
  if (!game) return []
  const label = (id: number, fallback: string) => room.players.find((p) => p.id === id)?.label ?? fallback
  const players = game.players.map((p) => ({ id: p.id, name: label(p.id, p.name) }))
  const order = game.turn_order ?? []
  const known = order.map((id) => players.find((p) => p.id === id)).filter((p) => p !== undefined)
  if (known.length === players.length) return known
  const first = Math.max(0, players.findIndex((p) => p.id === game.active_player_id))
  return [...players.slice(first), ...players.slice(0, first)]
}

// --- The time to answer ---------------------------------------------------------------

// How far this device's clock is behind the server's (ms), from an event's server_time
// and the moment it arrived. The countdown uses the server's clock, so a device whose own
// clock is wrong still shows the right time left.
export function clockOffset(serverTime: string, receivedAt: number): number {
  const server = Date.parse(serverTime)
  return Number.isNaN(server) ? 0 : server - receivedAt
}

// Whole seconds left before the deadline (never below 0), or null with no deadline.
export function secondsLeft(deadlineAt: string | null, localNow: number, offset: number): number | null {
  if (!deadlineAt) return null
  const deadline = Date.parse(deadlineAt)
  if (Number.isNaN(deadline)) return null
  return Math.max(0, Math.ceil((deadline - (localNow + offset)) / 1000))
}

// The time left in words: see components/game/timeText.ts (the same in every mode).
