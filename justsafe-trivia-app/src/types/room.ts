import type { CategoryId, Question } from '@/types/question'
import type { QuestionsPerPlayer, QuizDifficulty, QuizPhase, TimePerQuestion } from '@/types/quiz'
import type { DieFace, TriviaPhase } from '@/types/trivia'

// Multiplayer on several devices (01_PROJECT_DECISIONS/MULTIPLAYER_TECHNICAL_DESIGN.md).
// The server owns the room: these types mirror what it sends (backend/play/serializers.py).

export type RoomStatus = 'lobby' | 'playing' | 'finished' | 'closed'
export type CloseReason = 'host_left' | 'host_gone' | 'expired'
export type Presence = 'connected' | 'disconnected' | 'inactive' | 'left'

// Seconds per question (enforced for Trivia from phase C2): the options of every mode.
export { TIME_PER_QUESTION_OPTIONS, type TimePerQuestion } from '@/types/quiz'

// What the host chooses when creating a room. `facilitated`: facilitator mode (B9), the
// creator runs the session from this device and does not play (no seat).
export type RoomConfigInput =
  | {
      game_type: 'trivia'
      seats: number
      difficulty: QuizDifficulty
      time_per_question: TimePerQuestion
      facilitated: boolean
    }
  | {
      game_type: 'quiz'
      seats: number
      difficulty: QuizDifficulty
      time_per_question: TimePerQuestion
      facilitated: boolean
      questions_per_player: QuestionsPerPlayer
      category_ids: CategoryId[]
    }

export type RoomConfig = RoomConfigInput & {
  next_question: 'manual'
  parts_per_piece?: number
}

export interface RoomPlayer {
  id: number
  // As typed.
  name: string
  // Shown everywhere in the room: equal names get (A), (B)…
  label: string
  is_host: boolean
  role: 'player' | 'facilitator'
  presence: Presence
  // Turn order, from the start.
  seat: number | null
  has_account: boolean
  // Back after being away too long during the game (its turns were skipped), until this
  // player plays again.
  back_from_away?: boolean
}

// One answer of the game, judged by the server. Running out of time is a wrong answer with
// no option.
export interface RoomGameAnswer {
  player_id: number
  question_id: string
  category_id: CategoryId
  selected_option_id: string | null
  is_correct: boolean
  timed_out: boolean
  // The answer to a final question (the player had the four Kit pieces).
  final?: boolean
}

// The question while it is open: never its correct option or learning content.
export type OpenQuestion = Omit<Question, 'correctOptionId' | 'feedback' | 'source'>

// What both games' snapshots carry about their start (backend/play/serializers.py _start).
interface RoomGameStart {
  // When the host started the game (server clock).
  started_at?: string | null
  // When the game's own time begins, after the draw of the order on every device (server
  // clock): the countdown of the start's animation ends then, the same moment everywhere.
  starts_at?: string | null
  // The players' ids in the order they play, from the one the server drew to start: the
  // one order every device shows. Never drawn on a device.
  turn_order?: number[]
}

// The Trivia game the server runs (phase C2, backend/play/serializers.py game_snapshot).
// Questions keep the content's own shape.
export interface RoomTriviaGame extends RoomGameStart {
  game_type?: 'trivia'
  // As in the TypeScript engine; 'completed' as soon as the winning answer is given (or
  // nobody is left to play).
  phase: TriviaPhase
  turn_index: number
  player_index: number
  // Turn order.
  players: { id: number; name: string }[]
  active_player_id: number
  category_ids: CategoryId[]
  difficulty: QuizDifficulty
  parts_per_piece: number
  time_per_question: TimePerQuestion
  roll: DieFace | null
  // The current turn rolled the final die (the player has the four Kit pieces).
  final?: boolean
  category_id: CategoryId | null
  // When the open question runs out of time (server clock), or null.
  deadline_at: string | null
  // In an answer's learning state: when the game goes on by itself (server clock); null
  // once the active player chose to stay (HOLD), and in the other phases.
  continue_at?: string | null
  // While the question is open: the option the active player has chosen but not confirmed
  // (never an answer), or null.
  selected_option_id?: string | null
  // The same for the category after a "Choose" face, until it is confirmed.
  selected_category_id?: CategoryId | null
  winner_id: number | null
  // In the learning state: who plays after Continue (the turn rule, past any player away
  // too long or gone); null when the answer wins, and in the other phases.
  next_player_id?: number | null
  answers: RoomGameAnswer[]
  // Open (phase 'question') or revealed, with its learning content.
  question: OpenQuestion | Question | null
  // Every question already answered, revealed (for the Kit review).
  asked: Question[]
}

// The Quiz by turns the server runs (phase C5, backend/play/serializers.py _quiz_snapshot):
// the same rules as the Quiz on one device (core/quiz/quizEngine.ts).
export interface RoomQuizGame extends RoomGameStart {
  game_type: 'quiz'
  phase: QuizPhase
  turn_index: number
  // In seat order (their colours); the turns go round from first_player_index.
  players: { id: number; name: string }[]
  active_player_id: number
  first_player_index: number
  questions_per_player: number
  // 1-based: this question among the active player's own.
  question_number: number
  // The last turn of the game: no next player after it.
  last_turn: boolean
  category_ids: CategoryId[]
  difficulty: QuizDifficulty
  time_per_question: TimePerQuestion
  // Every player's questions, in asking order (ids only), and each one's category.
  question_ids_by_player: Record<string, string[]>
  plan_categories: Record<string, CategoryId>
  deadline_at: string | null
  continue_at?: string | null
  selected_option_id?: string | null
  winner_id: null
  next_player_id?: number | null
  answers: RoomGameAnswer[]
  question: OpenQuestion | Question | null
  asked: Question[]
}

export type RoomGame = RoomTriviaGame | RoomQuizGame

export interface RoomSnapshot {
  code: string
  status: RoomStatus
  close_reason: CloseReason | null
  version: number
  game_type: 'trivia' | 'quiz'
  config: RoomConfig
  seats: number
  player_count: number
  // Every seat held and every player connected: the host may start.
  ready: boolean
  // The link the QR encodes (the configured frontend address + #join/CODE).
  join_url: string
  players: RoomPlayer[]
  // Null in the lobby (and for a game C2 does not play).
  game: RoomGame | null
}

// Before joining: can this room be joined?
export interface RoomPreview {
  code: string
  status: RoomStatus
  game_type: 'trivia' | 'quiz'
  seats: number
  player_count: number
  joinable: 'open' | 'full' | 'started' | 'closed'
}

// Create and join answer with the room, who this device is, and its token (kept by the
// device for this room only).
export interface RoomMembership {
  room: RoomSnapshot
  participant_id: number
  token: string
}

export type RoomEventName =
  | 'STATE_SNAPSHOT'
  | 'PLAYER_JOINED'
  | 'PLAYER_LEFT'
  | 'PLAYER_CONNECTED'
  | 'PLAYER_DISCONNECTED'
  | 'PLAYER_RECONNECTED'
  | 'ROOM_READY'
  | 'GAME_STARTED'
  | 'ROOM_CLOSED'
  // The game (C2).
  | 'DICE_ROLLED'
  | 'CATEGORY_CHOICE'
  | 'CATEGORY_SELECTION_CHANGED'
  | 'CATEGORY_SELECTED'
  | 'QUESTION_STARTED'
  | 'OPTION_SELECTED'
  | 'ANSWER_SUBMITTED'
  | 'QUESTION_TIMED_OUT'
  | 'ANSWER_REVEALED'
  | 'TURN_CHANGED'
  | 'AUTO_CONTINUE_HELD'
  | 'PLAYER_INACTIVE'
  | 'GAME_FINISHED'

export interface RoomEvent {
  type: 'event'
  name: RoomEventName
  version: number
  server_time: string
  actor: number | null
  payload: {
    participant_id?: number
    // PLAYER_LEFT: left, timeout (away too long in the lobby) or removed (by the host, B9).
    reason?: string
    you?: number
    winner_id?: number | null
    is_correct?: boolean
    // PLAYER_RECONNECTED: back after being away too long (turns were skipped meanwhile).
    was_inactive?: boolean
  }
  state: RoomSnapshot
}
