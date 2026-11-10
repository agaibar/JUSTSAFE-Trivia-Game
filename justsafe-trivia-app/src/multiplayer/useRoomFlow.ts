import { useCallback, useEffect, useState } from 'react'
import { rememberTicket, ticketFor, type RoomTicket } from '@/multiplayer/deviceTokens'
import { parseJoinLink } from '@/multiplayer/roomCode'
import type { RoomMembership, RoomSnapshot } from '@/types/room'

// Multiple devices: the join screen, or this device in a room (its ticket, and the room
// as create / join returned it until the socket's first snapshot).
export type RoomFlow =
  | { screen: 'join'; code: string | null }
  | { screen: 'room'; ticket: RoomTicket; initial: RoomSnapshot | null }

// Multiple devices: joining a room, or in one. While in a room, its screens replace the
// rest of the app.
// - A join link (#join/<CODE>, from a QR or a shared link) opens it, at start-up or in a
//   tab where the app is already running.
// - In a room, the address bar keeps its join link: a reload comes straight back (this
//   device's ticket resumes the same player), and the address can be shared as it is.
// - A game on several devices being played (RoomView says so; not the lobby or the
//   results) is reported as `inRoomGame`. `onGameEnded` (stable) runs when it ends or this
//   device leaves it.
export function useRoomFlow({ onGameEnded }: { onGameEnded: () => void }) {
  const [roomFlow, setRoomFlow] = useState<RoomFlow | null>(takeJoinLink)
  useEffect(() => {
    const onHashChange = () => {
      const flow = takeJoinLink()
      if (flow) setRoomFlow(flow)
    }
    window.addEventListener('hashchange', onHashChange)
    return () => window.removeEventListener('hashchange', onHashChange)
  }, [])

  const roomCode = roomFlow?.screen === 'room' ? roomFlow.ticket.code : null
  useEffect(() => {
    if (!roomCode) return
    const { pathname, search } = window.location
    window.history.replaceState(null, '', `${pathname}${search}#join/${roomCode}`)
    return () => window.history.replaceState(null, '', pathname + search)
  }, [roomCode])

  // Entering a room keeps this device's ticket (see deviceTokens).
  const enterRoom = (membership: RoomMembership) => {
    const ticket = { code: membership.room.code, token: membership.token, participantId: membership.participant_id }
    rememberTicket(ticket)
    setRoomFlow({ screen: 'room', ticket, initial: membership.room })
  }

  const [roomGameOn, setRoomGameOn] = useState(false)
  const roomGameActive = useCallback(
    (active: boolean) => {
      setRoomGameOn(active)
      if (!active) onGameEnded()
    },
    [onGameEnded],
  )

  const inRoom = roomFlow?.screen === 'room'
  return {
    roomFlow,
    setRoomFlow,
    enterRoom,
    inRoom,
    inRoomGame: inRoom && roomGameOn,
    roomGameActive,
  }
}

// A join link in the address bar (#join/<CODE>), removed from it once read. A device
// already in that room (it kept its ticket) goes straight back to the room.
function takeJoinLink(): RoomFlow | null {
  if (typeof window === 'undefined') return null
  const code = parseJoinLink(window.location.hash)
  if (!code) return null
  window.history.replaceState(null, '', window.location.pathname + window.location.search)
  const ticket = ticketFor(code)
  return ticket ? { screen: 'room', ticket, initial: null } : { screen: 'join', code }
}
