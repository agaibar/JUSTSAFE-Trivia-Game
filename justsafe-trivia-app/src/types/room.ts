import type { CategoryId } from '@/types/question'
import type { QuestionsPerPlayer, QuizDifficulty } from '@/types/quiz'

// Multiplayer on several devices (01_PROJECT_DECISIONS/MULTIPLAYER_TECHNICAL_DESIGN.md).
// The server owns the room: these types mirror what it sends (backend/play/serializers.py).

export type RoomStatus = 'lobby' | 'playing' | 'finished' | 'closed'
export type CloseReason = 'host_left' | 'host_gone' | 'expired'
export type Presence = 'connected' | 'disconnected' | 'inactive' | 'left'

// Seconds per question, or null for no limit (enforced from phase C3).
export const TIME_PER_QUESTION_OPTIONS = [null, 30, 40, 50, 60] as const
export type TimePerQuestion = (typeof TIME_PER_QUESTION_OPTIONS)[number]

// What the host chooses when creating a room.
export type RoomConfigInput =
  | {
      game_type: 'trivia'
      seats: number
      difficulty: QuizDifficulty
      time_per_question: TimePerQuestion
    }
  | {
      game_type: 'quiz'
      seats: number
      difficulty: QuizDifficulty
      time_per_question: TimePerQuestion
      questions_per_player: QuestionsPerPlayer
      category_ids: CategoryId[]
    }

export type RoomConfig = RoomConfigInput & {
  next_question: 'manual'
  facilitated: false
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
}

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

export interface RoomEvent {
  type: 'event'
  name: RoomEventName
  version: number
  server_time: string
  actor: number | null
  payload: { participant_id?: number; reason?: string; you?: number }
  state: RoomSnapshot
}
