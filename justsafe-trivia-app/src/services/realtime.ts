// The realtime channel (WebSockets, Django Channels — see backend/). Used only by features
// that need it (Multiplayer, from phase C1); the single-device game never opens a socket.
//
// Sockets go to the page's own origin under /ws/ — like /api/, the Vite server forwards
// them to Django — so a phone that opened the app through the computer's LAN address
// talks to the same place. VITE_WS_BASE_URL can change it: a path on the page's own origin
// (a deployment under a prefix, e.g. /justsafe-api/ws) or a full ws:// or wss:// address.

type Location = Pick<globalThis.Location, 'protocol' | 'host'>

export function realtimeUrl(
  path: string,
  location: Location = window.location,
  configured: string | undefined = import.meta.env.VITE_WS_BASE_URL,
): string {
  const base = (configured?.trim() || '/ws').replace(/\/+$/, '')
  const origin = base.startsWith('/') ? `${location.protocol === 'https:' ? 'wss' : 'ws'}://${location.host}` : ''
  return `${origin}${base}/${path.replace(/^\/+/, '')}`
}

export type RealtimeHealth = { status: 'ok'; roundTripMs: number; serverTime: string } | { status: 'unavailable' }

type SocketLike = Pick<WebSocket, 'send' | 'close'> & {
  onopen: ((event: Event) => void) | null
  onmessage: ((event: MessageEvent) => void) | null
  onerror: ((event: Event) => void) | null
  onclose: ((event: CloseEvent) => void) | null
}

type HealthOptions = {
  timeoutMs?: number
  url?: string
  createSocket?: (url: string) => SocketLike
  now?: () => number
}

// Opens /ws/health/, waits for the server's hello, sends one ping, waits for its pong and
// closes. Never throws: anything else (no backend, refused, too slow) is "unavailable".
export function checkRealtimeHealth({
  timeoutMs = 5000,
  url = realtimeUrl('health/'),
  createSocket = (address) => new WebSocket(address),
  now = () => performance.now(),
}: HealthOptions = {}): Promise<RealtimeHealth> {
  return new Promise((resolve) => {
    let socket: SocketLike
    let done = false
    let sentAt = 0
    const pingId = `ping-${Math.random().toString(36).slice(2)}`

    const finish = (result: RealtimeHealth) => {
      if (done) return
      done = true
      clearTimeout(timer)
      try {
        socket.close()
      } catch {
        // Already closed.
      }
      resolve(result)
    }
    const timer = setTimeout(() => finish({ status: 'unavailable' }), timeoutMs)

    try {
      socket = createSocket(url)
    } catch {
      clearTimeout(timer)
      resolve({ status: 'unavailable' })
      return
    }
    socket.onerror = () => finish({ status: 'unavailable' })
    socket.onclose = () => finish({ status: 'unavailable' })
    socket.onmessage = (event) => {
      const message = parseMessage(event.data)
      if (message?.type === 'hello' && message.status === 'ok') {
        sentAt = now()
        socket.send(JSON.stringify({ type: 'ping', id: pingId }))
      } else if (message?.type === 'pong' && message.id === pingId && typeof message.server_time === 'string') {
        finish({ status: 'ok', roundTripMs: Math.max(0, Math.round(now() - sentAt)), serverTime: message.server_time })
      }
    }
  })
}

type ServerMessage = { type?: unknown; status?: unknown; id?: unknown; server_time?: unknown }

export function parseMessage(data: unknown): ServerMessage | null {
  if (typeof data !== 'string') return null
  try {
    const value: unknown = JSON.parse(data)
    return value && typeof value === 'object' ? (value as ServerMessage) : null
  } catch {
    return null
  }
}
