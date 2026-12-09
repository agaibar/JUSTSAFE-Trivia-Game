import { describe, expect, it, vi } from 'vitest'
import { forgetAllTickets, forgetTicket, rememberTicket, ticketFor } from '@/multiplayer/deviceTokens'
import {
  closedText,
  configSummary,
  facilitatorLine,
  LEAVE_CONFIRMATIONS,
  lobbyEyebrow,
  lobbyRule,
  PLACE_RELEASED_TEXT,
  eventAnnouncement,
  lobbySpeech,
  playerLine,
  playersCount,
  refusalText,
  REMOVED_TEXT,
  removeConfirmation,
  startWaitText,
  waitingText,
} from '@/multiplayer/lobbyText'
import {
  CLOSE_REFUSED,
  CLOSE_ROOM_ENDED,
  connectRoom,
  HEARTBEAT_MS,
  reconnectDelay,
  WAKE_CHECK_MS,
  type ConnectionStatus,
} from '@/multiplayer/roomConnection'
import { CODE_ALPHABET, normaliseCode, parseJoinLink, spokenCode } from '@/multiplayer/roomCode'
import { applyEvent, endFor, initialRoomState, me } from '@/multiplayer/roomState'
import type { RoomEvent, RoomPlayer, RoomSnapshot } from '@/types/room'

function player(id: number, label: string, extra: Partial<RoomPlayer> = {}): RoomPlayer {
  return {
    id,
    name: label,
    label,
    is_host: false,
    role: 'player',
    presence: 'connected',
    seat: null,
    has_account: false,
    ...extra,
  }
}

function room(players: RoomPlayer[], extra: Partial<RoomSnapshot> = {}): RoomSnapshot {
  return {
    code: 'K7M4RX',
    status: 'lobby',
    close_reason: null,
    version: 1,
    game_type: 'trivia',
    config: {
      game_type: 'trivia',
      seats: 4,
      difficulty: 'basic',
      time_per_question: 30,
      next_question: 'manual',
      facilitated: false,
      parts_per_piece: 2,
    },
    seats: 4,
    player_count: players.length,
    ready: false,
    join_url: 'http://frontend.test/#join/K7M4RX',
    players,
    game: null,
    ...extra,
  }
}

function event(name: RoomEvent['name'], state: RoomSnapshot, payload: RoomEvent['payload'] = {}): RoomEvent {
  return { type: 'event', name, version: state.version, server_time: '2026-10-27T12:00:00.000Z', actor: null, payload, state }
}

const HOST = player(1, 'Ana', { is_host: true })

describe('room codes and join links', () => {
  it('reads typed codes whatever the case, spaces or dashes', () => {
    expect(normaliseCode(' k7m-4rx ')).toBe('K7M4RX')
    expect(normaliseCode('K7M 4RX')).toBe('K7M4RX')
  })

  it('refuses what cannot be a code', () => {
    for (const text of ['K7M4R', 'K7M4RXX', 'K7M4R0', 'BOSS11', '']) expect(normaliseCode(text)).toBeNull()
  })

  it('uses no look-alike characters', () => {
    for (const ch of 'B8I1O0S5Z') expect(CODE_ALPHABET).not.toContain(ch)
  })

  it('opens a join link (#join/<CODE>) and nothing else', () => {
    expect(parseJoinLink('#join/K7M4RX')).toBe('K7M4RX')
    expect(parseJoinLink('#join/k7m4rx/')).toBe('K7M4RX')
    expect(parseJoinLink('#verify-email/abc/def')).toBeNull()
    expect(parseJoinLink('#join/NOPE')).toBeNull()
    expect(parseJoinLink('')).toBeNull()
  })

  it('opens the join flow from the shown / QR link, on localhost and on the LAN', () => {
    // The server's join_url, as the lobby shows it and the QR encodes it.
    for (const url of ['http://localhost:5199/#join/QJMH6U', 'http://192.168.0.238:5199/#join/QJMH6U']) {
      expect(parseJoinLink(new URL(url).hash)).toBe('QJMH6U')
    }
  })

  it('is spoken one character at a time', () => {
    expect(spokenCode('K7M4RX')).toBe('K 7 M 4 R X')
  })
})

describe('device tickets', () => {
  function memory() {
    const items = new Map<string, string>()
    return {
      getItem: (key: string) => items.get(key) ?? null,
      setItem: (key: string, value: string) => void items.set(key, value),
      removeItem: (key: string) => void items.delete(key),
    }
  }

  it('remembers the token per room and forgets it', () => {
    const storage = memory()
    rememberTicket({ code: 'K7M4RX', token: 'secret', participantId: 7 }, storage)
    expect(ticketFor('K7M4RX', storage)).toEqual({ code: 'K7M4RX', token: 'secret', participantId: 7 })
    expect(ticketFor('ACDEFG', storage)).toBeNull()
    forgetTicket('K7M4RX', storage)
    expect(ticketFor('K7M4RX', storage)).toBeNull()
  })

  it('signing out forgets every room ticket, nothing else (2026-11-26)', () => {
    const items = new Map<string, string>([['justsafe.profile', '{}']])
    const storage = {
      get length() {
        return items.size
      },
      key: (i: number) => [...items.keys()][i] ?? null,
      getItem: (key: string) => items.get(key) ?? null,
      setItem: (key: string, value: string) => void items.set(key, value),
      removeItem: (key: string) => void items.delete(key),
      clear: () => items.clear(),
    }
    rememberTicket({ code: 'K7M4RX', token: 'adrian', participantId: 7 }, storage)
    rememberTicket({ code: 'ACDEFG', token: 'other', participantId: 9 }, storage)
    forgetAllTickets(storage)
    expect(ticketFor('K7M4RX', storage)).toBeNull()
    expect(ticketFor('ACDEFG', storage)).toBeNull()
    expect(items.get('justsafe.profile')).toBe('{}')
    expect(() => forgetAllTickets(null)).not.toThrow()
  })

  it('survives broken or unavailable storage', () => {
    const broken = {
      getItem: () => '{not json',
      setItem: () => {
        throw new Error('quota')
      },
      removeItem: () => {
        throw new Error('blocked')
      },
    }
    expect(() => rememberTicket({ code: 'K7M4RX', token: 't', participantId: 1 }, broken)).not.toThrow()
    expect(ticketFor('K7M4RX', broken)).toBeNull()
    expect(() => forgetTicket('K7M4RX', broken)).not.toThrow()
    expect(ticketFor('K7M4RX', null)).toBeNull()
  })
})

describe('lobby texts', () => {
  it('the waiting room says which game it is and its rule, as the set-up did', () => {
    const trivia = room([HOST])
    expect(lobbyEyebrow(trivia)).toBe('Room · Trivia')
    expect(lobbyRule(trivia)).toContain('A correct answer rolls again; a wrong one passes the turn.')
    const quiz = room([HOST], { game_type: 'quiz' })
    expect(lobbyEyebrow(quiz)).toBe('Room · Quiz')
    expect(lobbyRule(quiz)).toContain('learn from each answer')
  })

  it('counts players against the seats', () => {
    expect(playersCount(room([HOST, player(2, 'María'), player(3, 'Pablo')]))).toBe('3 / 4 players')
  })

  it('says what the room is waiting for', () => {
    const three = room([HOST, player(2, 'María'), player(3, 'Pablo')])
    expect(waitingText(three, true)).toBe('Waiting for 1 more player…')
    expect(waitingText(room([HOST]), false)).toBe('Waiting for 3 more players…')
    const full = room([HOST, player(2, 'María'), player(3, 'Pablo'), player(4, 'Leo')], { ready: true })
    // Short, beside the count (2026-11-25); who starts it is said under the seats.
    expect(waitingText(full, true)).toBe('Everyone is here.')
    expect(waitingText(full, false)).toBe('Everyone is here.')
    expect(startWaitText(full, true)).toBeNull()
    expect(startWaitText(full, false)).toBe('Waiting for the host to start.')
    expect(lobbySpeech(full, 2).at(-1)).toBe('Waiting for Ana to start the game.')
    const away = room([HOST, player(2, 'María'), player(3, 'Pablo', { presence: 'disconnected' }), player(4, 'Leo')])
    expect(waitingText(away, true)).toBe('Waiting for Pablo to reconnect…')
  })

  it('marks you, the host and a lost connection', () => {
    expect(playerLine(HOST, 1)).toBe('Ana (you, host)')
    expect(playerLine(player(2, 'María (A)', { presence: 'disconnected' }), 1)).toBe('María (A) (connection lost)')
    expect(playerLine(player(3, 'María (B)'), 1)).toBe('María (B)')
  })

  it('summarises the set-up and reads the lobby', () => {
    const lobby = room([HOST, player(2, 'Leo')])
    expect(configSummary(lobby)).toBe('Trivia · Basic · 30 seconds per question')
    expect(lobbySpeech(lobby, 2)).toEqual([
      'Room K 7 M 4 R X.',
      'Trivia · Basic · 30 seconds per question.',
      '2 of 4 players: Ana (host), Leo (you).',
      'Waiting for 2 more players…',
    ])
  })

  it('announces changes, naming someone who already left', () => {
    const before = room([HOST, player(2, 'María')], { seats: 3 })
    const after = room([HOST], { seats: 3, version: 2 })
    expect(eventAnnouncement(event('PLAYER_LEFT', after, { participant_id: 2, reason: 'left' }), before, 1)).toBe(
      'María left. 1 of 3 players.',
    )
    expect(eventAnnouncement(event('PLAYER_LEFT', after, { participant_id: 2, reason: 'timeout' }), before, 1)).toBe(
      'María lost the connection and left the room. 1 of 3 players.',
    )
    expect(eventAnnouncement(event('PLAYER_JOINED', before, { participant_id: 2 }), null, 1)).toBe(
      'María joined. 2 of 3 players.',
    )
    // Nothing to announce to the device about its own arrival.
    expect(eventAnnouncement(event('PLAYER_JOINED', before, { participant_id: 2 }), null, 2)).toBeNull()
    expect(eventAnnouncement(event('ROOM_READY', before), null, 1)).toBe('Everyone is here.')
    expect(eventAnnouncement(event('ROOM_CLOSED', after, { reason: 'host_left' }), before, 2)).toBe(
      'The host closed the room.',
    )
  })

  it('shows the facilitator apart, never as one of the players (B9)', () => {
    const facilitator = player(1, 'Lucía', { is_host: true, role: 'facilitator' })
    const config = { ...room([]).config, seats: 2, facilitated: true }
    const lobby = room([facilitator, player(2, 'Leo')], { player_count: 1, seats: 2, config })
    expect(facilitatorLine(facilitator)).toBe('Facilitator · Lucía')
    expect(facilitatorLine(player(1, 'Facilitator', { is_host: true, role: 'facilitator' }))).toBe('Facilitator')
    expect(configSummary(lobby)).toBe('Trivia · Basic · 30 seconds per question · With a facilitator')
    expect(playersCount(lobby)).toBe('1 / 2 players')
    expect(waitingText(lobby, true)).toBe('Waiting for 1 more player…')
    expect(lobbySpeech(lobby, 1)).toEqual([
      'Room K 7 M 4 R X.',
      'Trivia · Basic · 30 seconds per question · With a facilitator.',
      'Facilitator · Lucía (you).',
      '1 of 2 players: Leo.',
      'Waiting for 1 more player…',
    ])
    // Nobody yet: "0 of 2 players", the facilitator not among them.
    const empty = room([facilitator], { player_count: 0, seats: 2, config })
    expect(playersCount(empty)).toBe('0 / 2 players')
    expect(lobbySpeech(empty, 1)[3]).toBe('0 of 2 players.')
    const full = room([facilitator, player(2, 'Leo'), player(3, 'Eva')], { player_count: 2, seats: 2, config })
    expect(waitingText(full, false)).toBe('Everyone is here.')
    expect(startWaitText(full, false)).toBe('Waiting for the facilitator to start.')
  })

  it('announces a removal and asks before removing (B9)', () => {
    const before = room([HOST, player(2, 'María (A)')], { seats: 3 })
    const after = room([HOST], { seats: 3, version: 2 })
    expect(eventAnnouncement(event('PLAYER_LEFT', after, { participant_id: 2, reason: 'removed' }), before, 1)).toBe(
      'María (A) was removed from the room. 1 of 3 players.',
    )
    // The removed device hears nothing here: it shows its own screen.
    expect(eventAnnouncement(event('PLAYER_LEFT', after, { participant_id: 2, reason: 'removed' }), before, 2)).toBeNull()
    const ask = removeConfirmation('María (A)')
    expect(ask.title).toBe('Remove María (A) from the room?')
    expect(ask.confirm).toBe('Remove María (A)')
    expect(ask.stay).not.toBe(ask.confirm)
    expect(ask.description).toContain('can join again with the room code')
    expect(refusalText('not_in_room')).toBe('This player is no longer in the room.')
    // A code this copy of the app does not know: the server's own words, not "went wrong".
    expect(refusalText('something_new', 'The server says why.')).toBe('The server says why.')
    // No code: never the server's technical words; a refused security token (CSRF) asks to
    // reload instead (2026-12-09).
    expect(refusalText(undefined, 'Authentication credentials were not provided.')).toBe(
      'Something went wrong. Please try again.',
    )
    expect(refusalText(undefined, "CSRF Failed: CSRF token from the 'X-Csrftoken' HTTP header incorrect.")).toBe(
      'Your session could not be confirmed. Please reload the page and try again.',
    )
    expect(refusalText('account_in_room')).toBe(
      'This account is already in this game. Use another account or join as a guest.',
    )
  })

  it('asks before leaving or closing, and says what closing does', () => {
    expect(LEAVE_CONFIRMATIONS['leave-lobby']).toMatchObject({ title: 'Leave the room?', confirm: 'Leave the room' })
    expect(LEAVE_CONFIRMATIONS['close-room'].title).toBe('Close the room for everyone?')
    expect(LEAVE_CONFIRMATIONS['close-room'].confirm).toBe('Close the room for everyone')
    expect(LEAVE_CONFIRMATIONS['close-room'].description).toContain('All the players will leave the room')
    for (const text of Object.values(LEAVE_CONFIRMATIONS)) {
      // Staying is always offered, and differs from the leaving choice.
      expect(text.stay).not.toBe(text.confirm)
      expect(text.description.length).toBeGreaterThan(0)
    }
  })

  it('explains refusals and closed rooms in plain words', () => {
    expect(refusalText('started')).toBe('This game has already started. New players cannot join.')
    expect(refusalText('not_found')).toBe('This room is no longer available.')
    expect(refusalText('closed')).toBe('This room is no longer available.')
    expect(refusalText('full')).toBe('This room is full.')
    expect(closedText('expired')).toBe('Nobody joined for 10 minutes, so the room was closed.')
  })
})

describe('room state on this device', () => {
  it('renders from the latest snapshot and learns who it is', () => {
    let state = initialRoomState(0)
    state = applyEvent(state, event('STATE_SNAPSHOT', room([HOST]), { you: 1 }))
    expect(state.you).toBe(1)
    expect(me(state)?.label).toBe('Ana')
    state = applyEvent(state, event('PLAYER_JOINED', room([HOST, player(2, 'Leo')], { version: 2 }), { participant_id: 2 }))
    expect(state.room?.player_count).toBe(2)
    expect(state.announcement).toBe('Leo joined. 2 of 4 players.')
  })

  it('never goes back to an older picture of the room', () => {
    let state = applyEvent(initialRoomState(1), event('PLAYER_JOINED', room([HOST, player(2, 'Leo')], { version: 5 })))
    state = applyEvent(state, event('PLAYER_CONNECTED', room([HOST], { version: 4 })))
    expect(state.room?.version).toBe(5)
  })

  it('knows when its place was freed after a long absence', () => {
    const state = applyEvent(
      initialRoomState(2),
      event('PLAYER_LEFT', room([HOST], { version: 4 }), { participant_id: 2, reason: 'timeout' }),
    )
    expect(state.ended).toBe('released')
  })

  it('knows when the host removed it from the lobby (B9)', () => {
    const state = applyEvent(
      initialRoomState(2),
      event('PLAYER_LEFT', room([HOST], { version: 4 }), { participant_id: 2, reason: 'removed' }),
    )
    expect(state.ended).toBe('removed')
    // The socket closing next keeps what the event said.
    expect(endFor('room_ended', null, state.ended)).toBe('removed')
    // Another player removed: this device stays in the room.
    const other = applyEvent(
      initialRoomState(1),
      event('PLAYER_LEFT', room([HOST], { version: 4 }), { participant_id: 2, reason: 'removed' }),
    )
    expect(other.ended).toBeNull()
    expect(REMOVED_TEXT).toContain('join again with the room code')
  })

  it('a refused return after the place was released is "released", not "closed"', () => {
    // The server answers not_participant (the token no longer belongs to the room), then
    // closes the socket as refused. The room itself may well be open.
    expect(endFor('refused', 'not_participant', null)).toBe('released')
    expect(endFor('refused', 'closed', null)).toBe('closed')
    expect(endFor('refused', 'not_found', null)).toBe('closed')
    expect(endFor('refused', 'left', null)).toBe('left')
    expect(endFor('refused', null, null)).toBe('refused')
    expect(endFor('room_ended', null, null)).toBe('closed')
    // Already known from an event (e.g. PLAYER_LEFT timeout seen live): kept.
    expect(endFor('room_ended', null, 'released')).toBe('released')
    expect(endFor('refused', 'not_participant', 'closed')).toBe('closed')
    expect(PLACE_RELEASED_TEXT).toBe(
      'Your previous place was released because this device was disconnected for too long. You can join again if there is space.',
    )
  })

  it('knows when the room was closed', () => {
    const closed = room([HOST], { status: 'closed', close_reason: 'host_gone', version: 3 })
    expect(applyEvent(initialRoomState(2), event('ROOM_CLOSED', closed, { reason: 'host_gone' })).ended).toBe('closed')
  })
})

// A scripted socket: what the server sends, and what the client sent.
class FakeSocket {
  sent: Record<string, unknown>[] = []
  closed = false
  onopen: ((event: Event) => void) | null = null
  onmessage: ((event: MessageEvent) => void) | null = null
  onclose: ((event: CloseEvent) => void) | null = null
  onerror: ((event: Event) => void) | null = null
  send(data: string) {
    this.sent.push(JSON.parse(data))
  }
  close() {
    this.closed = true
  }
  open() {
    this.onopen?.(new Event('open'))
  }
  receive(message: unknown) {
    this.onmessage?.({ data: JSON.stringify(message) } as MessageEvent)
  }
  drop(code = 1006) {
    this.onclose?.({ code } as CloseEvent)
  }
}

function harness() {
  vi.useFakeTimers()
  const sockets: FakeSocket[] = []
  const statuses: ConnectionStatus[] = []
  const events: RoomEvent[] = []
  const errors: string[] = []
  const ended: string[] = []
  // The page shown again / the network back, as the test says.
  const wakeListeners = new Set<() => void>()
  const connection = connectRoom(
    'K7M4RX',
    'secret-token',
    {
      onEvent: (e) => events.push(e),
      onStatus: (s) => statuses.push(s),
      onError: (code) => errors.push(code),
      onEnded: (reason) => ended.push(reason),
    },
    {
      url: 'ws://test/ws/rooms/K7M4RX/',
      createSocket: () => {
        const socket = new FakeSocket()
        sockets.push(socket)
        return socket
      },
      onWake: (callback) => {
        wakeListeners.add(callback)
        return () => wakeListeners.delete(callback)
      },
    },
  )
  const latest = () => sockets[sockets.length - 1]
  const wake = () => wakeListeners.forEach((callback) => callback())
  return { connection, sockets, latest, statuses, events, errors, ended, wake, wakeListeners }
}

describe('room connection', () => {
  it('identifies with the token in the first message, never in the address', () => {
    const { latest, statuses } = harness()
    latest().open()
    expect(latest().sent[0]).toMatchObject({ type: 'command', name: 'IDENTIFY', payload: { token: 'secret-token' } })
    expect(statuses).toEqual(['connecting'])
    vi.useRealTimers()
  })

  it('goes live on the snapshot and sends a heartbeat every 20 seconds', () => {
    const { latest, statuses, events } = harness()
    latest().open()
    latest().receive(event('STATE_SNAPSHOT', room([HOST]), { you: 1 }))
    expect(statuses.at(-1)).toBe('live')
    expect(events).toHaveLength(1)
    for (let beat = 0; beat < 2; beat++) {
      vi.advanceTimersByTime(HEARTBEAT_MS)
      // The server acknowledges each heartbeat.
      latest().receive({ type: 'ack', request_id: latest().sent.at(-1)?.request_id })
    }
    expect(latest().sent.filter((m) => m.name === 'HEARTBEAT')).toHaveLength(2)
    vi.useRealTimers()
  })

  it('replaces a socket that stays silent for a whole heartbeat', () => {
    const { latest, sockets, statuses } = harness()
    latest().open()
    latest().receive(event('STATE_SNAPSHOT', room([HOST])))
    vi.advanceTimersByTime(HEARTBEAT_MS) // heartbeat sent; no answer comes
    vi.advanceTimersByTime(HEARTBEAT_MS)
    expect(sockets[0].closed).toBe(true)
    expect(statuses.at(-1)).toBe('reconnecting')
    vi.advanceTimersByTime(reconnectDelay(0))
    expect(sockets).toHaveLength(2)
    vi.useRealTimers()
  })

  it('reconnects after a drop and identifies again', () => {
    const { latest, sockets, statuses } = harness()
    latest().open()
    latest().receive(event('STATE_SNAPSHOT', room([HOST])))
    latest().drop()
    expect(statuses.at(-1)).toBe('reconnecting')
    vi.advanceTimersByTime(reconnectDelay(0))
    expect(sockets).toHaveLength(2)
    latest().open()
    expect(latest().sent[0].name).toBe('IDENTIFY')
    vi.useRealTimers()
  })

  it('backs off: 1, 2, 4, 8, then every 10 seconds', () => {
    expect([0, 1, 2, 3, 4, 9].map(reconnectDelay)).toEqual([1000, 2000, 4000, 8000, 10000, 10000])
  })

  it('stops for good when the room ended or the server refused the device', () => {
    for (const [code, reason] of [
      [CLOSE_ROOM_ENDED, 'room_ended'],
      [CLOSE_REFUSED, 'refused'],
    ] as const) {
      const { latest, sockets, statuses, ended } = harness()
      latest().open()
      latest().drop(code)
      vi.advanceTimersByTime(60_000)
      expect(sockets).toHaveLength(1)
      expect(statuses.at(-1)).toBe('ended')
      expect(ended).toEqual([reason])
      vi.useRealTimers()
    }
  })

  it('passes refusals on, and sends commands with a request id', () => {
    const { connection, latest, errors } = harness()
    latest().open()
    const id = connection.send('START')
    expect(latest().sent.at(-1)).toMatchObject({ name: 'START', request_id: id })
    latest().receive({ type: 'error', request_id: id, code: 'not_ready' })
    expect(errors).toEqual(['not_ready'])
    vi.useRealTimers()
  })

  it('closing stops everything', () => {
    const { connection, latest, sockets } = harness()
    latest().open()
    connection.close()
    expect(latest().closed).toBe(true)
    latest().drop()
    vi.advanceTimersByTime(60_000)
    expect(sockets).toHaveLength(1)
    vi.useRealTimers()
  })

  // C3: back from sleep, from another app or tab, or the network back.
  describe('on waking up', () => {
    const live = () => {
      const h = harness()
      h.latest().open()
      h.latest().receive(event('STATE_SNAPSHOT', room([HOST]), { you: 1 }))
      return h
    }

    it('a pending reconnection happens at once, from the shortest delay again', () => {
      const { latest, sockets, wake, statuses } = live()
      // Several failed attempts: the next one would wait 8 s.
      for (let i = 0; i < 3; i++) {
        latest().drop()
        vi.advanceTimersByTime(reconnectDelay(i))
      }
      latest().drop()
      expect(sockets).toHaveLength(4)
      wake()
      expect(sockets).toHaveLength(5)
      latest().open()
      // The same device token: the server resumes the same player.
      expect(latest().sent[0]).toMatchObject({ name: 'IDENTIFY', payload: { token: 'secret-token' } })
      // No second socket from the cancelled retry.
      vi.advanceTimersByTime(reconnectDelay(3))
      expect(sockets).toHaveLength(5)
      // Dropped again before going live: the back-off starts again from 1 s.
      latest().drop()
      vi.advanceTimersByTime(reconnectDelay(0))
      expect(sockets).toHaveLength(6)
      latest().open()
      latest().receive(event('STATE_SNAPSHOT', room([HOST]), { you: 1 }))
      expect(statuses.at(-1)).toBe('live')
      vi.useRealTimers()
    })

    it('a live socket is checked at once and kept when the server answers', () => {
      const { latest, sockets, wake } = live()
      const before = latest().sent.length
      wake()
      expect(latest().sent.slice(before).map((m) => m.name)).toEqual(['HEARTBEAT'])
      latest().receive({ type: 'ack', request_id: latest().sent.at(-1)?.request_id })
      vi.advanceTimersByTime(WAKE_CHECK_MS)
      expect(sockets).toHaveLength(1)
      expect(sockets[0].closed).toBe(false)
      vi.useRealTimers()
    })

    it('a live socket silent for 5 seconds after waking up is replaced by one new socket', () => {
      const { latest, sockets, wake, statuses } = live()
      wake()
      vi.advanceTimersByTime(WAKE_CHECK_MS)
      expect(sockets[0].closed).toBe(true)
      expect(statuses.at(-1)).toBe('reconnecting')
      vi.advanceTimersByTime(reconnectDelay(0))
      expect(sockets).toHaveLength(2)
      // The old socket closing late changes nothing.
      sockets[0].drop()
      vi.advanceTimersByTime(60_000)
      expect(sockets).toHaveLength(2)
      latest().open()
      expect(latest().sent[0]).toMatchObject({ name: 'IDENTIFY', payload: { token: 'secret-token' } })
      vi.useRealTimers()
    })

    it('waking up again and again never opens more than one socket', () => {
      const { latest, sockets, wake } = live()
      latest().drop()
      wake()
      wake()
      wake()
      expect(sockets).toHaveLength(2)
      // Live again: each wake-up only checks it.
      latest().open()
      latest().receive(event('STATE_SNAPSHOT', room([HOST]), { you: 1 }))
      wake()
      wake()
      expect(sockets).toHaveLength(2)
      expect(latest().sent.filter((m) => m.name === 'HEARTBEAT')).toHaveLength(2)
      vi.useRealTimers()
    })

    it('a connection attempt still under way is left to finish', () => {
      const { sockets, wake } = harness()
      wake()
      expect(sockets).toHaveLength(1)
      vi.useRealTimers()
    })

    it('does nothing once the room ended or the connection was closed', () => {
      const ended = live()
      ended.latest().drop(CLOSE_ROOM_ENDED)
      ended.wake()
      expect(ended.sockets).toHaveLength(1)
      vi.useRealTimers()
      const closed = live()
      closed.connection.close()
      expect(closed.wakeListeners.size).toBe(0)
      vi.useRealTimers()
    })
  })
})
