import { useEffect, useRef, useState, type ComponentProps } from 'react'
import { Copy, Crown, Info, LogOut, Play, Presentation, UserMinus, UserRound, WifiOff } from 'lucide-react'
import { useAutoRead } from '@/accessibility/useAutoRead'
import ListenButton from '@/components/accessibility/ListenButton'
import LeaveRoomDialog from '@/components/multiplayer/LeaveRoomDialog'
import RemovePlayerDialog from '@/components/multiplayer/RemovePlayerDialog'
import RoomQr from '@/components/multiplayer/RoomQr'
import RoomTrivia from '@/components/multiplayer/RoomTrivia'
import { Button } from '@/components/ui/button'
import { useFocusOnMount } from '@/hooks/useFocusOnMount'
import { useRoom } from '@/hooks/useRoom'
import type { RoomTicket } from '@/multiplayer/deviceTokens'
import {
  closedText,
  configSummary,
  facilitatorLine,
  facilitatorOf,
  lobbySpeech,
  PLACE_RELEASED_TEXT,
  PLACE_RELEASED_TITLE,
  playersCount,
  playersOf,
  playerTags,
  refusalText,
  REMOVED_TEXT,
  REMOVED_TITLE,
  removePlayerLabel,
  ROOM_TEXT,
  turnOrderSpoken,
  waitingText,
  youSuffix,
} from '@/multiplayer/lobbyText'
import { spokenCode } from '@/multiplayer/roomCode'
import { gameInProgress, me } from '@/multiplayer/roomState'
import type { RoomPlayer, RoomSnapshot } from '@/types/room'
import { COMMON_TEXT } from '@/app/appText'

type RoomViewProps = {
  ticket: RoomTicket
  // The room as create / join returned it (shown until the socket's first snapshot).
  initialRoom: RoomSnapshot | null
  // Back to the start screen, after leaving or once the room is over.
  onExit: () => void
  // This device's place was released (too long away): join the same room again.
  onRejoin: (code: string) => void
  // The header's Menu, used during the game (see RoomTrivia).
  menu: ComponentProps<typeof RoomTrivia>['menu']
  // Whether a game is being played here (not its results): App shows the Menu then,
  // instead of the account entry, as in any round.
  onGameActive: (active: boolean) => void
}

// A room on this device: the lobby while players gather, then the game once the host
// starts (Trivia, phase C2), until its results. Everything shown comes from the server's
// snapshot.
function RoomView({ ticket, initialRoom, onExit, onRejoin, menu, onGameActive }: RoomViewProps) {
  const { state, start, leave, remove, game } = useRoom(ticket, initialRoom)
  const { room } = state
  const gameActive = gameInProgress(state)
  useEffect(() => {
    onGameActive(gameActive)
  }, [gameActive, onGameActive])
  useEffect(() => () => onGameActive(false), [onGameActive])
  // A finished game stays on screen for its results.
  const finishedGame = room?.status === 'finished' && room.game !== null

  // The room goes on; only this device's place was given up. Not "Room closed".
  if (state.ended === 'released') {
    return (
      <RoomEnded
        title={PLACE_RELEASED_TITLE}
        text={PLACE_RELEASED_TEXT}
        onExit={onExit}
        onRejoin={() => onRejoin(ticket.code)}
      />
    )
  }
  if (state.ended === 'left') {
    return <RoomEnded title={ROOM_TEXT.youLeftTitle} text={refusalText('left')} onExit={onExit} />
  }
  // The host removed this player from the lobby (B9); the room goes on without them.
  if (state.ended === 'removed') {
    return <RoomEnded title={REMOVED_TITLE} text={REMOVED_TEXT} onExit={onExit} />
  }
  if (!finishedGame && (state.ended || room?.status === 'closed' || room?.status === 'finished')) {
    return (
      <RoomEnded
        title={ROOM_TEXT.closedTitle}
        text={state.ended === 'refused' ? refusalText('closed') : closedText(room?.close_reason ?? null)}
        onExit={onExit}
      />
    )
  }
  if (!room) {
    return (
      <p role="status" className="text-muted-foreground">
        {ROOM_TEXT.connecting}
      </p>
    )
  }

  const self = me(state)
  const leaveAndExit = async () => {
    await leave()
    onExit()
  }
  return (
    // flex-1: a game takes the height left in the viewport (see TriviaGame).
    <div className="flex flex-1 flex-col gap-4">
      {state.connection === 'reconnecting' && (
        <p role="status" className="flex items-center gap-2 rounded-lg border-2 border-learning px-3 py-2 font-semibold">
          <WifiOff aria-hidden="true" className="size-5 shrink-0" />
          {ROOM_TEXT.reconnecting}
        </p>
      )}
      {room.game ? (
        <RoomTrivia
          room={room}
          you={state.you}
          clockOffset={state.clockOffset}
          announcement={state.announcement}
          error={state.error}
          backFromAway={state.backFromAway}
          commands={game}
          menu={menu}
          onLeave={leaveAndExit}
        />
      ) : room.status === 'playing' ? (
        <GameStarted room={room} you={state.you} onLeave={leaveAndExit} />
      ) : (
        <Lobby
          room={room}
          you={state.you}
          isHost={self?.is_host ?? false}
          announcement={state.announcement}
          error={state.error}
          onStart={start}
          onLeave={leaveAndExit}
          onRemove={remove}
        />
      )}
    </div>
  )
}

type LobbyProps = {
  room: RoomSnapshot
  you: number
  isHost: boolean
  announcement: string
  error: string | null
  onStart: () => void
  onLeave: () => void
  // The host removes a player who joined by mistake (B9).
  onRemove: (participantId: number) => void
}

// Room → players → QR / join → waiting → start. Phones: one column in that order.
// Desktop: the QR in a column beside the players and the actions, for the host's screen
// to be scanned from the room. The host can remove any other player, after confirming.
function Lobby({ room, you, isHost, announcement, error, onStart, onLeave, onRemove }: LobbyProps) {
  const headingRef = useFocusOnMount<HTMLHeadingElement>()
  const [confirming, setConfirming] = useState(false)
  const [removing, setRemoving] = useState<RoomPlayer | null>(null)
  const waitingRef = useRef<HTMLParagraphElement>(null)
  const chunks = lobbySpeech(room, you)
  useAutoRead('lobby', chunks)
  const waiting = waitingText(room, isHost)
  const freeSeats = Math.max(0, room.seats - room.player_count)
  const facilitator = facilitatorOf(room)

  return (
    <section
      aria-labelledby="lobby-title"
      className="mx-auto grid w-full max-w-5xl gap-8 lg:grid-cols-[minmax(0,1fr)_minmax(18rem,22rem)] lg:grid-rows-[auto_auto_1fr] lg:items-start"
    >
      <div className="flex flex-col gap-2 lg:col-span-2">
        <h1 id="lobby-title" ref={headingRef} tabIndex={-1} className="text-2xl font-bold outline-none sm:text-3xl">
          Room <RoomCode code={room.code} />
        </h1>
        <p className="text-muted-foreground">{configSummary(room)}</p>
        <div>
          <ListenButton source="lobby" chunks={chunks} what="the room" />
        </div>
      </div>

      <section aria-labelledby="players-title" className="flex min-w-0 flex-col gap-3 lg:col-start-1">
        {/* Facilitator mode (B9): the facilitator runs the session and takes no seat, so it
            is shown apart from the players, never counted among them. */}
        {facilitator && (
          <p className="flex min-h-12 flex-wrap items-center gap-x-3 gap-y-1 rounded-xl border-2 border-ink bg-ochre-surface px-4 py-2">
            <Presentation aria-hidden="true" className="size-5 shrink-0" />
            <span className="min-w-0 flex-1 text-lg font-semibold break-words">{facilitatorLine(facilitator)}</span>
            <span className="text-base text-muted-foreground">
              {facilitator.id === you ? 'you · ' : ''}does not play
            </span>
          </p>
        )}
        <h2 id="players-title" className="text-xl font-semibold">
          {playersCount(room)}
        </h2>
        <ul className="flex flex-col gap-2">
          {playersOf(room).map((player) => (
            <PlayerRow
              key={player.id}
              player={player}
              you={you}
              onRemove={isHost && player.id !== you && player.role === 'player' ? () => setRemoving(player) : undefined}
            />
          ))}
          {Array.from({ length: freeSeats }, (_, i) => (
            <li
              key={`free-${i}`}
              className="flex min-h-12 items-center rounded-xl border-2 border-dashed border-input px-4 text-muted-foreground"
            >
              {ROOM_TEXT.freeSeat}
            </li>
          ))}
        </ul>
        {/* The latest change, announced; also seen unless the box below says the same. */}
        <p
          aria-live="polite"
          className={announcement === waiting ? 'sr-only' : 'min-h-6 text-base text-muted-foreground'}
        >
          {announcement}
        </p>
      </section>

      <JoinPanel room={room} />

      <div className="flex min-w-0 flex-col gap-3 rounded-2xl border-2 border-primary/40 bg-card p-5 lg:col-start-1">
        <p ref={waitingRef} id="lobby-waiting" tabIndex={-1} className="text-lg font-semibold outline-none">
          {waiting}
        </p>
        {error && (
          <p role="alert" className="flex items-start gap-2 font-semibold text-learning">
            <Info aria-hidden="true" className="mt-1 size-5 shrink-0" />
            {refusalText(error)}
          </p>
        )}
        {isHost && (
          <Button
            size="touch"
            className="w-full gap-2 aria-disabled:opacity-60 sm:w-auto sm:self-start"
            // Never silently disabled: pressed too early, it points to what is missing.
            aria-disabled={!room.ready}
            aria-describedby="lobby-waiting"
            onClick={() => (room.ready ? onStart() : waitingRef.current?.focus())}
          >
            <Play aria-hidden="true" className="size-5" />
            {ROOM_TEXT.startGame}
          </Button>
        )}
        <Button
          variant="outline"
          size="touch"
          className="w-full gap-2 sm:w-auto sm:self-start"
          onClick={() => setConfirming(true)}
        >
          <LogOut aria-hidden="true" className="size-5" />
          {isHost ? ROOM_TEXT.closeRoom : ROOM_TEXT.leaveRoom}
        </Button>
        {isHost && <p className="text-base text-muted-foreground">{ROOM_TEXT.closeRoomHint}</p>}
      </div>
      <LeaveRoomDialog
        kind={isHost ? 'close-room' : 'leave-lobby'}
        open={confirming}
        onOpenChange={setConfirming}
        onConfirm={onLeave}
      />
      <RemovePlayerDialog
        label={removing?.label ?? null}
        onOpenChange={(open) => !open && setRemoving(null)}
        onConfirm={() => {
          if (removing) onRemove(removing.id)
          setRemoving(null)
        }}
      />
    </section>
  )
}

// Seen as one word, heard one character at a time ("K 7 M 4 R X").
function RoomCode({ code, className = 'font-mono tracking-[0.15em]' }: { code: string; className?: string }) {
  return (
    <>
      <span aria-hidden="true" className={className}>
        {code}
      </span>
      <span className="sr-only">{spokenCode(code)}</span>
    </>
  )
}

type PlayerRowProps = {
  player: RoomPlayer
  you: number
  // The host's Remove (another player, in the lobby); absent otherwise.
  onRemove?: () => void
}

function PlayerRow({ player, you, onRemove }: PlayerRowProps) {
  const tags = playerTags(player, you)
  const away = player.presence !== 'connected'
  return (
    <li
      className={`flex min-h-12 flex-wrap items-center gap-x-3 gap-y-2 rounded-xl border-2 px-4 py-2 ${
        player.id === you ? 'border-primary bg-primary/5' : 'border-input bg-card'
      }`}
    >
      {player.is_host ? (
        <Crown aria-hidden="true" className="size-5 shrink-0 text-primary" />
      ) : away ? (
        <WifiOff aria-hidden="true" className="size-5 shrink-0 text-muted-foreground" />
      ) : (
        <UserRound aria-hidden="true" className="size-5 shrink-0 text-muted-foreground" />
      )}
      <span className={`min-w-0 flex-1 text-lg font-semibold break-words ${away ? 'text-muted-foreground' : ''}`}>
        {player.label}
      </span>
      {tags.length > 0 && <span className="text-base text-muted-foreground">{tags.join(' · ')}</span>}
      {onRemove && (
        <Button
          variant="outline"
          aria-haspopup="dialog"
          aria-label={removePlayerLabel(player.label)}
          className="h-auto min-h-11 shrink-0 gap-1.5 px-3 text-base"
          onClick={onRemove}
        >
          <UserMinus aria-hidden="true" className="size-5" />
          {ROOM_TEXT.remove}
        </Button>
      )}
    </li>
  )
}

// The QR (the join link), the code to type and the link itself: three ways in. The text
// shows the same join link the QR encodes, room code included.
function JoinPanel({ room }: { room: RoomSnapshot }) {
  const [copied, setCopied] = useState(false)
  // The clipboard needs a secure context (localhost, HTTPS): not on a LAN address.
  const canCopy = typeof navigator !== 'undefined' && !!navigator.clipboard && window.isSecureContext

  return (
    <section
      aria-labelledby="join-panel-title"
      className="flex flex-col items-center gap-4 rounded-2xl border-2 border-input bg-card p-5 text-center lg:col-start-2 lg:row-span-2 lg:row-start-2"
    >
      <h2 id="join-panel-title" className="text-xl font-semibold">
        {ROOM_TEXT.joinThisRoom}
      </h2>
      <RoomQr url={room.join_url} label={`QR code to join room ${spokenCode(room.code)}`} />
      <p className="text-base">{ROOM_TEXT.scanOrEnter}</p>
      <p>
        <RoomCode code={room.code} className="font-mono text-4xl font-bold tracking-[0.2em]" />
      </p>
      <p className="flex flex-col text-base text-muted-foreground">
        {ROOM_TEXT.joinAt}
        <span className="font-semibold break-all text-foreground">{room.join_url}</span>
      </p>
      {canCopy && (
        <Button
          variant="outline"
          className="h-auto min-h-12 gap-2 px-3 text-base"
          onClick={() => {
            void navigator.clipboard.writeText(room.join_url).then(() => setCopied(true))
          }}
        >
          <Copy aria-hidden="true" className="size-5" />
          {copied ? ROOM_TEXT.linkCopied : ROOM_TEXT.copyLink}
        </Button>
      )}
    </section>
  )
}

// A started game this version cannot play on several devices yet (the Quiz, phase C5):
// everyone is in the game together, with its turn order.
function GameStarted({ room, you, onLeave }: { room: RoomSnapshot; you: number; onLeave: () => void }) {
  const headingRef = useFocusOnMount<HTMLHeadingElement>()
  const [confirming, setConfirming] = useState(false)
  const seated = [...room.players].filter((p) => p.seat !== null).sort((a, b) => (a.seat ?? 0) - (b.seat ?? 0))
  const order = seated.map((p) => (p.id === you ? youSuffix(p.label) : p.label))
  const note = ROOM_TEXT.startedNote
  useAutoRead('room-started', [ROOM_TEXT.gameStartedSpoken, turnOrderSpoken(order), note])

  return (
    <section aria-labelledby="started-title" className="mx-auto flex w-full max-w-xl flex-col gap-6">
      <h1 id="started-title" ref={headingRef} tabIndex={-1} className="text-2xl font-bold outline-none sm:text-3xl">
        {ROOM_TEXT.gameStarted}
      </h1>
      <p className="text-muted-foreground">
        {ROOM_TEXT.room} <RoomCode code={room.code} /> · {configSummary(room)}
      </p>
      <section aria-labelledby="order-title" className="flex flex-col gap-2">
        <h2 id="order-title" className="text-xl font-semibold">
          {ROOM_TEXT.turnOrder}
        </h2>
        <ol className="flex list-decimal flex-col gap-1 pl-6 text-lg">
          {order.map((line) => (
            <li key={line}>{line}</li>
          ))}
        </ol>
      </section>
      <p className="flex items-start gap-2 rounded-lg border border-dashed border-input px-3 py-2 text-muted-foreground">
        <Info aria-hidden="true" className="mt-1 size-4 shrink-0" />
        {note}
      </p>
      <Button
        variant="outline"
        size="touch"
        className="w-full gap-2 sm:w-auto sm:self-start"
        onClick={() => setConfirming(true)}
      >
        <LogOut aria-hidden="true" className="size-5" />
        {ROOM_TEXT.leaveGame}
      </Button>
      <LeaveRoomDialog kind="leave-game" open={confirming} onOpenChange={setConfirming} onConfirm={onLeave} />
    </section>
  )
}

type RoomEndedProps = { title: string; text: string; onExit: () => void; onRejoin?: () => void }

function RoomEnded({ title, text, onExit, onRejoin }: RoomEndedProps) {
  const headingRef = useFocusOnMount<HTMLHeadingElement>()
  return (
    <section aria-labelledby="ended-title" className="mx-auto flex w-full max-w-xl flex-col items-start gap-4">
      <h1 id="ended-title" ref={headingRef} tabIndex={-1} className="text-2xl font-bold outline-none sm:text-3xl">
        {title}
      </h1>
      <p role="alert" className="text-lg">
        {text}
      </p>
      {onRejoin && (
        <Button size="touch" onClick={onRejoin}>
          {ROOM_TEXT.joinAgain}
        </Button>
      )}
      <Button size="touch" variant={onRejoin ? 'outline' : 'default'} onClick={onExit}>
        {COMMON_TEXT.backToStart}
      </Button>
    </section>
  )
}

export default RoomView
