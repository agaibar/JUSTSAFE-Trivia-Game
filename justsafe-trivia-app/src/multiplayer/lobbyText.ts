// What the room screens say, as data: the lobby's lines, announcements for changes, and
// plain-language refusals. Shared by the screen, its read-aloud and the live region, so
// they never differ. Functional wording for phase C1; the visual iteration comes later.
import { SESSION_NOT_CONFIRMED } from '@/account/accountText'
import { DIFFICULTY_LABELS, QUIZ_DESCRIPTION, timeLabel } from '@/components/quiz/quizText'
import { TRIVIA_DESCRIPTION_ONE_DEVICE, TRIVIA_SETUP_DESCRIPTION_ONE_DEVICE } from '@/components/trivia/triviaText'
import { spokenCode } from '@/multiplayer/roomCode'
import type { CloseReason, RoomEvent, RoomPlayer, RoomSnapshot } from '@/types/room'

export const GAME_NAMES = { trivia: 'Trivia', quiz: 'Quiz' } as const

export { timeLabel }

export const playersCount = (room: Pick<RoomSnapshot, 'player_count' | 'seats'>) =>
  `${room.player_count} / ${room.seats} players`

// Said rather than shown: "2 of 4 players".
export const playersCountSpoken = (room: Pick<RoomSnapshot, 'player_count' | 'seats'>) =>
  `${room.player_count} of ${room.seats} players`

export function configSummary(room: RoomSnapshot): string {
  const parts: string[] = [GAME_NAMES[room.game_type], DIFFICULTY_LABELS[room.config.difficulty]]
  if (room.config.game_type === 'quiz') parts.push(`${room.config.questions_per_player} questions each`)
  parts.push(timeLabel(room.config.time_per_question))
  if (room.config.facilitated) parts.push('With a facilitator')
  return parts.join(' · ')
}

// The waiting room's eyebrow, and the rule of its game (as said when the room was set up).
export const lobbyEyebrow = (room: RoomSnapshot) => `Room · ${GAME_NAMES[room.game_type]}`
export const lobbyRule = (room: RoomSnapshot) =>
  room.game_type === 'trivia' ? TRIVIA_DESCRIPTION_ONE_DEVICE : QUIZ_DESCRIPTION

// Phones (mobile review, 2026-11-25): the rule in one short sentence (the full one is read).
export const lobbyRuleShort = (room: RoomSnapshot) =>
  room.game_type === 'trivia' ? TRIVIA_SETUP_DESCRIPTION_ONE_DEVICE : 'Answer, learn, and see how you did in each category.'

// Phones and tablets (2026-11-25): the free seats as one row, e.g. "3 free seats".
export const freeSeatsText = (count: number) => (count === 1 ? '1 free seat' : `${count} free seats`)

export const hostOf = (room: RoomSnapshot) => room.players.find((p) => p.is_host)

// Facilitator mode (B9): the facilitator is shown apart, never as one of the players.
export const facilitatorOf = (room: RoomSnapshot) => room.players.find((p) => p.role === 'facilitator')
export const playersOf = (room: RoomSnapshot) => room.players.filter((p) => p.role === 'player')

// The name a facilitator gets when none is typed (the name is optional in that mode).
export const FACILITATOR_LABEL = 'Facilitator'

// "Facilitator", with the name if one was typed: "Facilitator · Lucía".
export function facilitatorLine(facilitator: RoomPlayer): string {
  const named = facilitator.name !== FACILITATOR_LABEL
  return named ? `${FACILITATOR_LABEL} · ${facilitator.label}` : FACILITATOR_LABEL
}

// Under the list: what the room is waiting for, from this device's point of view.
// (The same for every device since 2026-11-25: `_youAreHost` is kept for its callers.)
export function waitingText(room: RoomSnapshot, _youAreHost: boolean): string {
  const missing = room.seats - room.player_count
  if (missing > 0) return `Waiting for ${missing} more ${missing === 1 ? 'player' : 'players'}…`
  const away = room.players.filter((p) => p.role === 'player' && p.presence !== 'connected')
  if (away.length > 0) return `Waiting for ${away.map((p) => p.label).join(', ')} to reconnect…`
  // 2026-11-25: short, beside the count; who starts the game is said under the seats
  // (startWaitText), never in a long sentence with a name here.
  return EVERYONE_HERE
}

export const EVERYONE_HERE = 'Everyone is here.'

// Under the seats, once everyone is here, on every device but the one that starts the
// game: one short line, never a name (a long one would wrap). None for the host.
export function startWaitText(room: RoomSnapshot, youAreHost: boolean): string | null {
  if (youAreHost || waitingText(room, youAreHost) !== EVERYONE_HERE) return null
  return facilitatorOf(room) ? 'Waiting for the facilitator to start.' : 'Waiting for the host to start.'
}

// After the name in the list.
export function playerTags(player: RoomPlayer, you: number | null): string[] {
  const tags: string[] = []
  if (player.id === you) tags.push('you')
  if (player.is_host) tags.push('host')
  if (player.presence === 'disconnected') tags.push('connection lost')
  return tags
}

export function playerLine(player: RoomPlayer, you: number | null): string {
  const tags = playerTags(player, you)
  return tags.length > 0 ? `${player.label} (${tags.join(', ')})` : player.label
}

// Read when the lobby appears (and by Listen).
export function lobbySpeech(room: RoomSnapshot, you: number | null): string[] {
  const youAreHost = room.players.find((p) => p.id === you)?.is_host ?? false
  const facilitator = facilitatorOf(room)
  const players = playersOf(room)
  return [
    `Room ${spokenCode(room.code)}.`,
    `${configSummary(room)}.`,
    ...(facilitator ? [`${facilitatorLine(facilitator)}${facilitator.id === you ? ' (you)' : ''}.`] : []),
    players.length > 0
      ? `${playersCountSpoken(room)}: ${players.map((p) => playerLine(p, you)).join(', ')}.`
      : `${playersCountSpoken(room)}.`,
    waitingText(room, youAreHost),
    // Heard with who it is (seen without the name, so it stays on one line).
    ...(startWaitText(room, youAreHost) ? [spokenStartWait(room)] : []),
  ]
}

function spokenStartWait(room: RoomSnapshot): string {
  if (facilitatorOf(room)) return 'Waiting for the facilitator to start the game.'
  return `Waiting for ${hostOf(room)?.label ?? 'the host'} to start the game.`
}

export function closedText(reason: CloseReason | null): string {
  switch (reason) {
    case 'host_left':
      return 'The host closed the room.'
    case 'host_gone':
      return 'The host lost the connection, so the room was closed.'
    case 'expired':
      return 'Nobody joined for 10 minutes, so the room was closed.'
    default:
      return 'This room is no longer available.'
  }
}

// One short sentence for screen readers (and the visible "latest change" line) when
// something happens in the room. `before` is the room before the event: a player who
// left is no longer in the new snapshot. Nothing to say for this device's own arrival.
export function eventAnnouncement(event: RoomEvent, before: RoomSnapshot | null, you: number | null): string | null {
  const room = event.state
  const id = event.payload.participant_id
  const label = (snapshot: RoomSnapshot | null) => snapshot?.players.find((p) => p.id === id)?.label
  const name = label(room) ?? label(before) ?? 'A player'
  const youAreHost = room.players.find((p) => p.id === you)?.is_host ?? false
  switch (event.name) {
    case 'PLAYER_JOINED':
      return id === you ? null : `${name} joined. ${playersCountSpoken(room)}.`
    case 'PLAYER_LEFT':
      if (id === you) return null
      if (event.payload.reason === 'removed') return `${name} was removed from the room. ${playersCountSpoken(room)}.`
      return event.payload.reason === 'timeout'
        ? `${name} lost the connection and left the room. ${playersCountSpoken(room)}.`
        : `${name} left. ${playersCountSpoken(room)}.`
    case 'PLAYER_DISCONNECTED':
      return id === you ? null : `${name} lost the connection. Waiting for them to come back.`
    case 'PLAYER_RECONNECTED':
      // Back after the game went on without you: also seen until your turn (RoomTrivia).
      if (id === you) return event.payload.was_inactive ? BACK_FROM_AWAY_TEXT : null
      return `${name} is back.`
    case 'ROOM_READY':
      return youAreHost ? EVERYONE_HERE : `${EVERYONE_HERE} Waiting for the host to start.`
    case 'GAME_STARTED':
      return 'The game has started.'
    // The game (C2). The screens say the die, the question and the result themselves;
    // these are what happens on its own, or to someone else.
    case 'TURN_CHANGED': {
      const next = room.players.find((p) => p.id === id)
      const turn = next?.id === you ? 'Your turn.' : `${next?.label ?? 'The next player'}'s turn.`
      // `participant_id` is the next player; who was away was announced on its own.
      return event.payload.reason === 'inactive' ? `The turn passes. ${turn}` : turn
    }
    case 'AUTO_CONTINUE_HELD':
      return id === you ? null : `${name} stays on this screen. The game waits for them to continue.`
    case 'QUESTION_TIMED_OUT':
      return id === you ? 'Time is up. You ran out of time.' : `Time is up. ${name} ran out of time.`
    case 'PLAYER_INACTIVE':
      return id === you ? null : `${name} has been away for too long. Their turns are skipped until they come back.`
    case 'GAME_FINISHED':
      // The Quiz (C5) has no winner: it ends when every question was played.
      if (room.game?.game_type === 'quiz') return 'The game is over. See the results.'
      return event.payload.winner_id == null
        ? 'The game is over: nobody else is left to play.'
        : null
    case 'ROOM_CLOSED':
      return closedText((event.payload.reason as CloseReason | undefined) ?? null)
    default:
      return null
  }
}

// The server's refusal codes, in plain words (join, leave, start). `detail`: the server's
// own words for its refusal — shown for a code this app does not know yet (e.g. an older
// copy of the app still open on a phone, 2026-11-26), never "Something went wrong" when
// the server said exactly what happened. A refused security token (CSRF, 2026-12-09) asks
// to reload the page.
export function refusalText(code: string | undefined, detail?: string): string {
  switch (code) {
    case 'not_found':
    case 'closed':
      return 'This room is no longer available.'
    case 'started':
      return 'This game has already started. New players cannot join.'
    case 'full':
      return 'This room is full.'
    case 'left':
      return 'You left this game.'
    case 'not_ready':
      return 'Not everyone is here yet.'
    case 'not_host':
      return 'Only the host can start the game.'
    case 'not_your_turn':
      return 'It is not your turn.'
    case 'time_up':
      return 'Time ran out before your answer arrived.'
    case 'no_questions':
      return 'There are no questions for this game. Choose another difficulty.'
    case 'not_in_room':
      return 'This player is no longer in the room.'
    case 'account_in_room':
      return 'This account is already in this game. Use another account or join as a guest.'
    case 'unavailable':
      return SERVER_UNAVAILABLE
    default:
      if (detail?.startsWith('CSRF Failed')) return SESSION_NOT_CONFIRMED
      return code && detail ? detail : 'Something went wrong. Please try again.'
  }
}

export const SERVER_UNAVAILABLE =
  'The game server cannot be reached. Check that this device is on the same Wi-Fi network as the host, then try again.'

// Leaving is never one tap: what each confirmation says. The host's "Close the room"
// closes it for everyone; after the start, a player who leaves cannot come back.
export type LeaveKind = 'leave-lobby' | 'close-room' | 'leave-game'

export type LeaveConfirmation = { title: string; description: string; stay: string; confirm: string }

export const LEAVE_CONFIRMATIONS: Record<LeaveKind, LeaveConfirmation> = {
  'leave-lobby': {
    title: 'Leave the room?',
    description: 'Your place will be freed for another player. To come back, you would need to join again.',
    stay: 'Stay in the room',
    confirm: 'Leave the room',
  },
  'close-room': {
    title: 'Close the room for everyone?',
    description: 'All the players will leave the room, and nobody will be able to join it any more.',
    stay: 'Keep the room open',
    confirm: 'Close the room for everyone',
  },
  'leave-game': {
    title: 'Leave the game?',
    description: 'You will leave this game and cannot come back to it.',
    stay: 'Stay in the game',
    confirm: 'Leave the game',
  },
}

// The host removes a player who joined by mistake (B9), lobby only. Never one tap: what
// the confirmation says. The player can join again with the code (no block list).
export function removeConfirmation(label: string): LeaveConfirmation {
  return {
    title: `Remove ${label} from the room?`,
    description: `${label} will leave the room and their place will be free. They can join again with the room code.`,
    stay: `Keep ${label} in the room`,
    confirm: `Remove ${label}`,
  }
}

// This device's player was removed from the lobby by the host.
export const REMOVED_TITLE = 'You were removed from the room'
export const REMOVED_TEXT =
  'The host removed you from this room. If this was a mistake, you can join again with the room code.'

// Facilitator mode (B9), on the set-up: what changes when it is on.
export const FACILITATOR_MODE_DESCRIPTION =
  "You run the session from this device and don't play. The players join with their own devices; this screen follows the game."

// The Menu during a game on several devices: not a pause.
export const ROOM_MENU_DESCRIPTION = 'The game goes on for everyone while this menu is open.'

// Back on this device after being away too long during the game (PLAYER_RECONNECTED
// was_inactive): the game went on without this player. Shown until their turn comes.
export const BACK_FROM_AWAY_TEXT =
  "You were away, so the game went on without you and your turns were skipped. You'll play again when the turn comes back to you."

// This device was away longer than the lobby's 30 s grace: its place was given up, but
// the room itself goes on.
export const PLACE_RELEASED_TITLE = 'Your place was released'
export const PLACE_RELEASED_TEXT =
  'Your previous place was released because this device was disconnected for too long. You can join again if there is space.'

// The rooms' screens: the room itself (lobby, started, ended), creating and joining one,
// and the in-game Menu.
export const ROOM_TEXT = {
  room: 'Room',
  youLeftTitle: 'You left the game',
  closedTitle: 'Room closed',
  connecting: 'Connecting to the room…',
  reconnecting: 'Connection lost. Reconnecting…',
  loadingGame: 'Loading the game…',
  freeSeat: 'Free seat',
  // A seat's compact label (the host's crown beside it).
  youTag: 'You',
  connectionLostTag: 'Connection lost',
  startGame: 'Start game',
  closeRoom: 'Close the room',
  leaveRoom: 'Leave the room',
  closeRoomHint: 'If you close the room, everyone leaves it.',
  remove: 'Remove',
  joinThisRoom: 'Join this room',
  // The waiting room (2026-11-20).
  lobbyTitleHost: 'Your room is ready',
  lobbyTitleGuest: "You're in the room",
  invitePlayers: 'Invite players',
  scanOrEnter: 'Scan the QR code with the phone’s camera, or enter the code:',
  // Phones (2026-11-25): the same, short enough for the QR's side.
  scanOrEnterShort: 'Scan the QR code or enter the code:',
  joinAt: 'Join a room at',
  copyLink: 'Copy link',
  linkCopied: 'Link copied',
  turnOrder: 'Turn order',
  leaveGame: 'Leave the game',
  joinAgain: 'Join again',
  backToGame: 'Back to the game',
  yourName: 'Your name',
  nameMissing: 'Enter your name.',
} as const

export const removePlayerLabel = (label: string) => `Remove ${label}`
export const youSuffix = (label: string) => `${label} (you)`
export const turnOrderSpoken = (order: string[]) => `Turn order: ${order.join(', ')}.`
// As the game starts on several devices (GameStartIntro).
export const STARTS_WORD = 'starts!'
// The start's draw of the order (2026-11-25), on every device as the game starts.
export const DRAW_TEXT = {
  drawing: 'Drawing the order…',
  // The first row of the settled order (2026-12-16).
  firstTag: 'Starts',
} as const
export const startsText = (name: string) => `${name} ${STARTS_WORD}`

export const ROOM_SETUP_TEXT = {
  title: 'Create a room',
  intro: 'Multiplayer · Multiple devices · Set up your game.',
  nameHint: 'Shown to the other players.',
  // With Facilitator mode, as short as the hints without it (2026-11-20), so each stays on
  // its label's row: that you do not play is said by the option itself and by "Your room".
  nameHintFacilitated: 'Optional. Shown to the players.',
  facilitatorMode: 'Facilitator mode',
  // The "i" button beside it, which shows its explanation.
  facilitatorInfo: 'What is Facilitator mode?',
  players: 'Players',
  playersHint: 'You included. The game starts when everyone has joined.',
  playersHintFacilitated: 'Not counting you. The game starts when all have joined.',
  questionsPerPlayer: 'Questions per player',
  yourRoom: 'Your room',
  withFacilitator: "With a facilitator: you don't play",
  create: 'Create room',
  creating: 'Creating the room…',
} as const

// "Trivia · 4 players", as the set-up's summary says it.
export const roomSetupSummary = (game: string, seats: number) => `${game} · ${seats} players`

export const JOIN_TEXT = {
  title: 'Join a room',
  intro: 'Multiplayer · Multiple devices.',
  roomCode: 'Room code',
  looking: 'Looking for the room…',
  nameHint: 'Shown to the other players. Any name is fine.',
  join: 'Join room',
  joining: 'Joining…',
} as const

export const enterCodeText = (length: number) => `Enter the ${length}-character room code.`
