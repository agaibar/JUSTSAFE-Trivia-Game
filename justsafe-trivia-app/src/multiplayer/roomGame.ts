// Trivia on several devices (phase C2): the server runs the game; this turns its snapshot
// into what the shared Trivia screens render (a TriviaSession, and only the questions this
// device may know), plus the time left to answer. Pure: nothing here decides anything —
// the die, the question, the judgement and the turn all come from the server.
import type { Question } from '@/types/question'
import type { RoomSnapshot } from '@/types/room'
import type { TriviaPhase, TriviaSession } from '@/types/trivia'

export type RoomTriviaView = {
  session: TriviaSession
  bank: Question[]
  // This device's player, as the session names players.
  you: string
  // The active player is this device's, connected, and the game is on.
  canAct: boolean
  // The last answer ran out of time (shown with its learning state).
  timedOut: boolean
  // When the open question runs out of time (server clock), or null.
  deadlineAt: string | null
  // The game is over (the room is finished).
  over: boolean
}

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
  if (!game) return null
  const label = (id: number, fallback: string) => room.players.find((p) => p.id === id)?.label ?? fallback
  const over = game.phase === 'completed'
  // A game won ends on the winning answer's learning state, then each device goes to the
  // results on its own; a game with nobody left goes straight to the results.
  const phase: TriviaPhase = over && game.winner_id !== null && !resultsSeen ? 'feedback' : game.phase
  const current = openQuestion(game.question)
  const bank = [...game.asked.filter((q) => q.id !== current?.id), ...(current ? [current] : [])]
  const session: TriviaSession = {
    config: {
      players: game.players.map((p) => ({ id: String(p.id), name: label(p.id, p.name) })),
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
          ...(game.category_id ? { categoryId: game.category_id } : {}),
          ...(game.question ? { questionId: game.question.id } : {}),
        }
      : undefined,
    answers: game.answers.map((a) => ({
      playerId: String(a.player_id),
      questionId: a.question_id,
      categoryId: a.category_id,
      // Ran out of time: no option was chosen (none is marked).
      selectedOptionId: a.selected_option_id ?? '',
      isCorrect: a.is_correct,
    })),
  }
  const self = room.players.find((p) => p.id === you)
  const last = game.answers.at(-1)
  return {
    session,
    bank,
    you: String(you),
    canAct:
      room.status === 'playing' && !over && game.active_player_id === you && self?.presence === 'connected',
    timedOut: phase === 'feedback' && last?.timed_out === true,
    deadlineAt: game.phase === 'question' ? game.deadline_at : null,
    over,
  }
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

export const TIME_UP_TEXT = 'Time is up'

export function timeLeftText(seconds: number): string {
  if (seconds <= 0) return TIME_UP_TEXT
  return seconds === 1 ? '1 second left' : `${seconds} seconds left`
}

// Screen readers hear the time left only at these moments, never every second.
export const TIME_ANNOUNCEMENTS = [30, 10, 5] as const

// What the live region holds for screen readers: the time left at a threshold, else
// nothing (emptying a live region is not announced). A threshold skipped, e.g. by a device
// asleep, is not said.
export function timeAnnouncement(seconds: number | null): string {
  return seconds !== null && (TIME_ANNOUNCEMENTS as readonly number[]).includes(seconds) ? timeLeftText(seconds) : ''
}
