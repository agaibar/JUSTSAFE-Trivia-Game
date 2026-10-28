// One device's live connection to its room (backend/play/consumers.py, ws/rooms/<code>/).
// Opens the socket, identifies with the device token (first message, never in the URL),
// keeps it alive with a heartbeat, and reconnects after a drop — the server keeps the
// seat for 30 s in the lobby, so a short loss of signal changes nothing. It stops for good
// when the server says the room ended for this device, or refused it. A socket that stays
// silent for a whole heartbeat (the server acknowledges each one) is taken as dead — a
// phone that went offline may never see it close — and replaced. When the device wakes
// up (the page is shown again, or the network is back), it does not wait for that: a
// pending retry connects at once, and a live socket is checked at once (see onWake).
import { parseMessage, realtimeUrl } from '@/services/realtime'
import type { RoomEvent } from '@/types/room'

// The server's close codes (4000–4999 belong to the application).
export const CLOSE_ROOM_ENDED = 4000
export const CLOSE_REFUSED = 4003

export const HEARTBEAT_MS = 20_000
// After a wake-up, a live socket that stays silent this long is replaced.
export const WAKE_CHECK_MS = 5_000
const RECONNECT_DELAYS_MS = [1_000, 2_000, 4_000, 8_000]
const MAX_RECONNECT_DELAY_MS = 10_000

// 1 s, 2 s, 4 s, 8 s, then every 10 s.
export const reconnectDelay = (attempt: number) => RECONNECT_DELAYS_MS[attempt] ?? MAX_RECONNECT_DELAY_MS

export type ConnectionStatus = 'connecting' | 'live' | 'reconnecting' | 'ended'

export type RoomConnectionHandlers = {
  onEvent: (event: RoomEvent) => void
  onStatus: (status: ConnectionStatus) => void
  // A command refused by the server (e.g. not_ready), with the request it answers.
  onError: (code: string, requestId?: string) => void
  // No more reconnecting: the room ended for this device, or the server refused it.
  onEnded: (reason: 'room_ended' | 'refused') => void
}

// An event (with the room's snapshot), an error, or an ack.
type ServerMessage = { type?: string; name?: string; state?: unknown; code?: string; request_id?: string }

type SocketLike = {
  send: (data: string) => void
  close: () => void
  onopen: ((event: Event) => void) | null
  onmessage: ((event: MessageEvent) => void) | null
  onclose: ((event: CloseEvent) => void) | null
  onerror: ((event: Event) => void) | null
}

type Options = {
  url?: string
  createSocket?: (url: string) => SocketLike
  setTimer?: (callback: () => void, ms: number) => unknown
  clearTimer?: (timer: unknown) => void
  // Calls back when the device may have been asleep or offline; returns the unsubscribe.
  onWake?: (callback: () => void) => () => void
}

// The page shown again (screen unlocked, back to the tab or the app) or the network back.
function onPageWake(callback: () => void): () => void {
  if (typeof window === 'undefined' || typeof document === 'undefined') return () => {}
  const visible = () => {
    if (document.visibilityState === 'visible') callback()
  }
  document.addEventListener('visibilitychange', visible)
  window.addEventListener('online', callback)
  return () => {
    document.removeEventListener('visibilitychange', visible)
    window.removeEventListener('online', callback)
  }
}

export type RoomConnection = {
  // Sends a command; returns its request id (the server's ack or error carries it).
  send: (name: string, payload?: Record<string, unknown>) => string
  close: () => void
}

export function connectRoom(
  code: string,
  token: string,
  handlers: RoomConnectionHandlers,
  {
    url = realtimeUrl(`rooms/${code}/`),
    createSocket = (address) => new WebSocket(address),
    setTimer = (callback, ms) => setTimeout(callback, ms),
    clearTimer = (timer) => clearTimeout(timer as ReturnType<typeof setTimeout>),
    onWake = onPageWake,
  }: Options = {},
): RoomConnection {
  let socket: SocketLike | null = null
  let attempt = 0
  let stopped = false
  let live = false
  let retryTimer: unknown = null
  let heartbeatTimer: unknown = null
  let nextRequest = 0
  // Anything from the server since the last heartbeat.
  let heard = true

  const write = (name: string, payload: Record<string, unknown> = {}) => {
    const requestId = `${name.toLowerCase()}-${++nextRequest}`
    try {
      socket?.send(JSON.stringify({ type: 'command', name, request_id: requestId, payload }))
    } catch {
      // Not open: the reconnection identifies again and the server sends the room.
    }
    return requestId
  }

  const beat = (ms = HEARTBEAT_MS) => {
    heartbeatTimer = setTimer(() => {
      heartbeatTimer = null
      if (!heard) {
        // Silent since the last heartbeat: give this socket up and connect again.
        const dead = socket
        socket = null
        live = false
        dead?.close()
        scheduleRetry()
        return
      }
      heard = false
      write('HEARTBEAT')
      beat()
    }, ms)
  }

  // Awake again: the same token, so the server resumes this device's participant.
  const wake = () => {
    if (stopped) return
    if (retryTimer !== null) {
      // Waiting to retry: now, and from the shortest delay again.
      clearTimer(retryTimer)
      retryTimer = null
      attempt = 0
      open()
    } else if (live) {
      // Is the socket still alive? A heartbeat now, unanswered for 5 s: replaced.
      if (heartbeatTimer !== null) clearTimer(heartbeatTimer)
      heard = false
      write('HEARTBEAT')
      beat(WAKE_CHECK_MS)
    }
    // Still connecting: that attempt decides.
  }

  const stopTimers = () => {
    if (retryTimer !== null) clearTimer(retryTimer)
    if (heartbeatTimer !== null) clearTimer(heartbeatTimer)
    retryTimer = heartbeatTimer = null
  }

  const end = (reason: 'room_ended' | 'refused') => {
    stopped = true
    stopTimers()
    handlers.onStatus('ended')
    handlers.onEnded(reason)
  }

  const open = () => {
    let current: SocketLike
    try {
      current = createSocket(url)
    } catch {
      scheduleRetry()
      return
    }
    socket = current
    current.onopen = () => write('IDENTIFY', { token })
    current.onmessage = (message) => {
      heard = true
      const data = parseMessage(message.data) as ServerMessage | null
      if (!data) return
      if (data.type === 'event' && data.state) {
        if (data.name === 'STATE_SNAPSHOT' && !live) {
          live = true
          attempt = 0
          handlers.onStatus('live')
          beat()
        }
        handlers.onEvent(data as RoomEvent)
      } else if (data.type === 'error' && typeof data.code === 'string') {
        handlers.onError(data.code, data.request_id)
      }
    }
    current.onerror = () => {
      // onclose follows and decides.
    }
    current.onclose = (event) => {
      if (socket !== current) return
      socket = null
      live = false
      if (heartbeatTimer !== null) clearTimer(heartbeatTimer)
      heartbeatTimer = null
      if (stopped) return
      if (event.code === CLOSE_ROOM_ENDED) end('room_ended')
      else if (event.code === CLOSE_REFUSED) end('refused')
      else scheduleRetry()
    }
  }

  function scheduleRetry() {
    if (stopped) return
    handlers.onStatus('reconnecting')
    retryTimer = setTimer(() => {
      retryTimer = null
      open()
    }, reconnectDelay(attempt++))
  }

  handlers.onStatus('connecting')
  open()
  const stopWaking = onWake(wake)

  return {
    send: write,
    close: () => {
      stopped = true
      stopTimers()
      stopWaking()
      const current = socket
      socket = null
      current?.close()
    },
  }
}
