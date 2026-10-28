// This device's view of its room, updated only from what the server sends: every event
// carries the full snapshot, so the screen renders from `room` and uses the event for the
// announcement. Pure, so it is tested without a socket.
import { eventAnnouncement } from '@/multiplayer/lobbyText'
import { clockOffset } from '@/multiplayer/roomGame'
import type { ConnectionStatus } from '@/multiplayer/roomConnection'
import type { RoomEvent, RoomSnapshot } from '@/types/room'

export type RoomViewState = {
  connection: ConnectionStatus
  room: RoomSnapshot | null
  // This device's participant.
  you: number
  // The latest change, said by the live region ("Ana joined. 2 of 4 players.").
  announcement: string
  // A refused command, in the server's code (e.g. not_ready).
  error: string | null
  // Why this device is no longer in the room, once it is not (see RoomEnd).
  ended: RoomEnd | null
  // The server's clock minus this device's (ms), from the latest event: the countdown to
  // answer follows the server's clock.
  clockOffset: number
}

// - closed: the room itself is over (closed, or no longer exists);
// - released: this device's place was given up after too long away (the room goes on);
// - left: this player left the started game earlier;
// - refused: any other refusal.
export type RoomEnd = 'closed' | 'released' | 'left' | 'refused'

export function initialRoomState(you: number, room: RoomSnapshot | null = null): RoomViewState {
  return { connection: 'connecting', room, you, announcement: '', error: null, ended: null, clockOffset: 0 }
}

export function applyEvent(state: RoomViewState, event: RoomEvent, receivedAt: number = Date.now()): RoomViewState {
  // An older picture of the room never replaces a newer one (events can cross).
  if (state.room && event.version < state.room.version) return state
  const you = event.payload.you ?? state.you
  const announcement = eventAnnouncement(event, state.room, you)
  // Away past the lobby's 30 s grace while still listening: the server freed the place.
  const released =
    event.name === 'PLAYER_LEFT' && event.payload.participant_id === you && event.payload.reason === 'timeout'
  return {
    ...state,
    room: event.state,
    you,
    announcement: announcement ?? state.announcement,
    error: null,
    ended: event.state.status === 'closed' ? 'closed' : released ? 'released' : state.ended,
    clockOffset: clockOffset(event.server_time, receivedAt),
  }
}

// The socket stopped for good. Why, from this device's point of view: the server's last
// refusal says it. A device coming back after its place was released is refused as "not a
// participant" (its token no longer belongs to the room) — the room itself may well be open.
export function endFor(
  reason: 'room_ended' | 'refused',
  lastError: string | null,
  known: RoomEnd | null,
): RoomEnd {
  if (known) return known
  if (reason === 'room_ended') return 'closed'
  switch (lastError) {
    case 'not_participant':
      return 'released'
    case 'closed':
    case 'not_found':
      return 'closed'
    case 'left':
      return 'left'
    default:
      return 'refused'
  }
}

// The player this device is, in the current snapshot.
export const me = (state: RoomViewState) => state.room?.players.find((p) => p.id === state.you) ?? null
