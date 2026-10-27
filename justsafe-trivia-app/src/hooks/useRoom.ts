import { useCallback, useEffect, useRef, useState } from 'react'
import { forgetTicket, type RoomTicket } from '@/multiplayer/deviceTokens'
import { connectRoom, type RoomConnection } from '@/multiplayer/roomConnection'
import { applyEvent, endFor, initialRoomState, type RoomViewState } from '@/multiplayer/roomState'
import { leaveRoom } from '@/services/roomsApi'
import type { RoomSnapshot } from '@/types/room'

// The room this device is in, live: the snapshot from the server, the connection's state,
// and the two things a player can do in the lobby (the host: start; everyone: leave).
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

  return { state, start, leave }
}
