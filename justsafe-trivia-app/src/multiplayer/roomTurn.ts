// Several devices (2026-12-15): whose turn it is, as this device shows it at a glance —
// "yours" (the active player's own device) or "waiting" (another seated player's turn).
// The facilitator, a finished game and the lobby have no turn state: nothing is dimmed.
import type { RoomSnapshot } from '@/types/room'

export type RoomTurn = { state: 'yours' } | { state: 'waiting'; name: string }

export function roomTurn(room: RoomSnapshot, you: number): RoomTurn | null {
  const game = room.game
  if (room.status !== 'playing' || !game || game.phase === 'completed') return null
  const self = room.players.find((p) => p.id === you)
  if (!self || self.role !== 'player' || self.seat === null) return null
  if (game.active_player_id === you) return { state: 'yours' }
  const active = room.players.find((p) => p.id === game.active_player_id)
  return { state: 'waiting', name: active?.label ?? game.players.find((p) => p.id === game.active_player_id)?.name ?? '' }
}
