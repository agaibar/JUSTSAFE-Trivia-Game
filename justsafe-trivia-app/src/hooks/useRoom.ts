import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { forgetTicket, type RoomTicket } from '@/multiplayer/deviceTokens'
import { connectRoom, type RoomConnection } from '@/multiplayer/roomConnection'
import { applyEvent, endFor, initialRoomState, type RoomViewState } from '@/multiplayer/roomState'
import { ApiError } from '@/services/apiClient'
import { leaveRoom, removePlayer } from '@/services/roomsApi'
import type { CategoryId } from '@/types/question'
import type { RoomSnapshot } from '@/types/room'

// The room this device is in, live: the snapshot from the server, the connection's state,
// what can be done in the lobby (the host: start, remove a player; everyone: leave), and
// the game commands (C2).
// Every rule is checked by the server; this only sends and renders.
export function useRoom(ticket: RoomTicket, initialRoom: RoomSnapshot | null) {
  const [state, setState] = useState<RoomViewState>(() => initialRoomState(ticket.participantId, initialRoom))
  const connection = useRef<RoomConnection | null>(null)

  useEffect(() => {
    const live = connectRoom(ticket.code, ticket.token, {
      onEvent: (event) => setState((prev) => applyEvent(prev, event)),
      onStatus: (status) => setState((prev) => ({ ...prev, connection: status })),
      onError: (code) => setState((prev) => ({ ...prev, error: code })),
      onEnded: (reason) => {
        // The room is over for this device: its token is of no further use.
        forgetTicket(ticket.code)
        setState((prev) => ({ ...prev, ended: endFor(reason, prev.error, prev.ended) }))
      },
    })
    connection.current = live
    return () => {
      live.close()
      connection.current = null
    }
  }, [ticket.code, ticket.token])

  const start = useCallback(() => {
    setState((prev) => ({ ...prev, error: null }))
    connection.current?.send('START')
  }, [])

  // Leaving is a request (it works even while the socket is reconnecting). Whatever the
  // answer, this device is out: it forgets the room. The socket closes after the request,
  // so the others hear "Ana left", not first "Ana lost the connection".
  const leave = useCallback(async () => {
    try {
      await leaveRoom(ticket.code, ticket.token)
    } catch {
      // The server frees the seat after 30 s without this device anyway.
    } finally {
      forgetTicket(ticket.code)
      connection.current?.close()
    }
  }, [ticket.code, ticket.token])

  // The host removes a player who joined by mistake (B9): a request, like leaving. The
  // room's event updates every device; a refusal is shown as the lobby's error.
  const remove = useCallback(
    async (participantId: number) => {
      setState((prev) => ({ ...prev, error: null }))
      try {
        await removePlayer(ticket.code, ticket.token, participantId)
      } catch (error) {
        const code = error instanceof ApiError ? (error.fields.code?.[0] ?? 'unavailable') : 'unavailable'
        setState((prev) => ({ ...prev, error: code }))
      }
    },
    [ticket.code, ticket.token],
  )

  // The game (C2). Each command says which turn and phase this device was showing, so the
  // server refuses a double tap or an old screen; everything else is decided there.
  const latest = useRef(state)
  useEffect(() => {
    latest.current = state
  }, [state])
  const play = useCallback((name: string, payload: Record<string, unknown> = {}) => {
    const game = latest.current.room?.game
    if (!game) return
    setState((prev) => ({ ...prev, error: null }))
    connection.current?.send(name, { turn: game.turn_index, phase: game.phase, ...payload })
  }, [])
  const game = useMemo(
    () => ({
      roll: () => play('ROLL'),
      continueTurn: () => play('CONTINUE'),
      // "Stay on this screen": no automatic continue for this learning state.
      hold: () => play('HOLD'),
      choose: (categoryId: CategoryId) => play('CHOOSE_CATEGORY', { category_id: categoryId }),
      // Not the choice: the other devices see the category chosen until it is confirmed.
      selectCategory: (categoryId: CategoryId) => play('SELECT_CATEGORY', { category_id: categoryId }),
      answer: (optionId: string) => play('ANSWER', { option_id: optionId }),
      // Not an answer: the other devices see the option chosen until it is confirmed.
      select: (optionId: string) => play('SELECT_OPTION', { option_id: optionId }),
    }),
    [play],
  )

  return { state, start, leave, remove, game }
}
