import { describe, expect, it } from 'vitest'
import { checkRealtimeHealth, parseMessage, realtimeUrl } from '@/services/realtime'

describe('realtime address', () => {
  it('uses the page’s own origin under /ws/', () => {
    expect(realtimeUrl('health/', { protocol: 'http:', host: 'localhost:5199' }, undefined)).toBe(
      'ws://localhost:5199/ws/health/',
    )
    // A phone that opened the app through the computer's LAN address.
    expect(realtimeUrl('/health/', { protocol: 'http:', host: '192.168.0.238:5199' }, '')).toBe(
      'ws://192.168.0.238:5199/ws/health/',
    )
  })

  it('uses wss on an HTTPS page, and a configured base if given', () => {
    expect(realtimeUrl('health/', { protocol: 'https:', host: 'trivia.example' }, undefined)).toBe(
      'wss://trivia.example/ws/health/',
    )
    expect(realtimeUrl('health/', { protocol: 'http:', host: 'x' }, 'wss://rt.example/ws/')).toBe(
      'wss://rt.example/ws/health/',
    )
  })

  it('a configured path stays on the page’s own origin (a deployment under a prefix)', () => {
    const page = { protocol: 'https:', host: 'development.ibercivis.es' }
    expect(realtimeUrl('rooms/ABC123/', page, '/justsafe-api/ws')).toBe(
      'wss://development.ibercivis.es/justsafe-api/ws/rooms/ABC123/',
    )
    expect(realtimeUrl('health/', { protocol: 'http:', host: '127.0.0.1:5200' }, '/justsafe-api/ws/')).toBe(
      'ws://127.0.0.1:5200/justsafe-api/ws/health/',
    )
  })
})

// A scripted socket: what the server would send, and what the client sent.
function fakeSocket(script: (socket: FakeSocket) => void) {
  const created: FakeSocket[] = []
  const createSocket = (url: string) => {
    const socket = new FakeSocket(url)
    created.push(socket)
    queueMicrotask(() => script(socket))
    return socket
  }
  return { created, createSocket }
}

class FakeSocket {
  sent: unknown[] = []
  closed = false
  onopen: ((event: Event) => void) | null = null
  onmessage: ((event: MessageEvent) => void) | null = null
  onerror: ((event: Event) => void) | null = null
  onclose: ((event: CloseEvent) => void) | null = null
  url: string
  constructor(url: string) {
    this.url = url
  }
  send(data: string) {
    this.sent.push(JSON.parse(data))
    const ping = JSON.parse(data)
    queueMicrotask(() => this.serverSays({ type: 'pong', id: ping.id, server_time: '2026-10-27T12:00:00.000Z' }))
  }
  close() {
    this.closed = true
  }
  serverSays(message: unknown) {
    this.onmessage?.({ data: JSON.stringify(message) } as MessageEvent)
  }
}

describe('realtime health check', () => {
  it('ok after hello → ping → pong, with the round trip, and the socket closed', async () => {
    let clock = 100
    const { created, createSocket } = fakeSocket((s) => {
      clock = 100
      s.serverSays({ type: 'hello', status: 'ok', server_time: '2026-10-27T12:00:00.000Z' })
    })
    const result = await checkRealtimeHealth({ url: 'ws://x/ws/health/', createSocket, now: () => (clock += 20) })
    expect(result).toEqual({ status: 'ok', roundTripMs: 20, serverTime: '2026-10-27T12:00:00.000Z' })
    expect(created[0].sent).toEqual([{ type: 'ping', id: expect.stringMatching(/^ping-/) }])
    expect(created[0].closed).toBe(true)
  })

  it('unavailable — never an error — when the socket fails, closes or stays silent', async () => {
    const failing = fakeSocket((s) => s.onerror?.(new Event('error')))
    await expect(checkRealtimeHealth({ createSocket: failing.createSocket, url: 'ws://x' })).resolves.toEqual({
      status: 'unavailable',
    })
    const closing = fakeSocket((s) => s.onclose?.({} as CloseEvent))
    await expect(checkRealtimeHealth({ createSocket: closing.createSocket, url: 'ws://x' })).resolves.toEqual({
      status: 'unavailable',
    })
    const silent = fakeSocket(() => {})
    await expect(
      checkRealtimeHealth({ createSocket: silent.createSocket, url: 'ws://x', timeoutMs: 10 }),
    ).resolves.toEqual({ status: 'unavailable' })
    expect(silent.created[0].closed).toBe(true)
    const throwing = () => {
      throw new Error('bad url')
    }
    await expect(checkRealtimeHealth({ createSocket: throwing, url: 'ws://x' })).resolves.toEqual({
      status: 'unavailable',
    })
  })

  it('reads server messages safely', () => {
    expect(parseMessage('{"type":"pong","id":"a"}')).toEqual({ type: 'pong', id: 'a' })
    expect(parseMessage('not json')).toBeNull()
    expect(parseMessage(42)).toBeNull()
    expect(parseMessage('"text"')).toBeNull()
  })
})
