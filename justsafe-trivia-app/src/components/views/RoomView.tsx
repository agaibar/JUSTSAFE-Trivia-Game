import { useCallback, useEffect, useRef, useState, type ComponentProps } from 'react'
import { Check, Copy, Crown, Info, LogOut, Play, Presentation, UserMinus, WifiOff } from 'lucide-react'
import { useAutoRead } from '@/accessibility/useAutoRead'
import ListenButton from '@/components/accessibility/ListenButton'
import { QuizMark, TriviaMark } from '@/components/game/GameModePicker'
import GameStartIntro from '@/components/multiplayer/GameStartIntro'
import LeaveRoomDialog from '@/components/multiplayer/LeaveRoomDialog'
import RemovePlayerDialog from '@/components/multiplayer/RemovePlayerDialog'
import RoomQr from '@/components/multiplayer/RoomQr'
import RoomTrivia from '@/components/multiplayer/RoomTrivia'
import PlayerBadge from '@/components/quiz/PlayerBadge'
import { PLAYER_NAME_ONE_LINE } from '@/components/quiz/playerNames'
import { Button } from '@/components/ui/button'
import { useFocusOnMount } from '@/hooks/useFocusOnMount'
import { useRoom } from '@/hooks/useRoom'
import type { RoomTicket } from '@/multiplayer/deviceTokens'
import {
  closedText,
  configSummary,
  facilitatorLine,
  facilitatorOf,
  lobbyEyebrow,
  lobbyRule,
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
import { cn } from '@/lib/utils'
import { entryColor } from '@/types/quiz'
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
  // The game starting while this device was in the waiting room (2026-11-24): a short
  // transition shows the order of play and who starts. Not when coming back to a game
  // already under way (a reload, a reconnection).
  const inLobby = useRef(false)
  const [intro, setIntro] = useState(false)
  const status = room?.status
  const firstTurn = room?.game?.turn_index === 0
  useEffect(() => {
    if (status === 'lobby') inLobby.current = true
    else if (status === 'playing' && firstTurn && inLobby.current) {
      inLobby.current = false
      setIntro(true)
    } else if (status !== undefined) inLobby.current = false
  }, [status, firstTurn])
  const endIntro = useCallback(() => setIntro(false), [])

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
      {room.game && intro && (
        <GameStartIntro
          // Their colours by the order they entered (the server lists the players so).
          players={room.game.players.map((p, i) => ({
            id: String(p.id),
            name: room.players.find((q) => q.id === p.id)?.label ?? p.name,
            color: entryColor(i),
          }))}
          firstIndex={room.game.player_index}
          onDone={endIntro}
        />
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

// The waiting room: the game created, the ways in (QR, code, link), who is here and the
// free seats, the wait, and Start for the host. The host can remove any other player,
// after confirming.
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
    // A waiting room (2026-11-20), drawn as the pre-game screen: the game card with the
    // ochre band, what game was created, then — large screens — the ways in on the left
    // and who is here, the wait and Start on the right. Phones: one column, the players
    // and the actions first, the ways in after them. Centred in the height the window
    // leaves (2026-11-23, as the pre-game screen): a small room leaves no large empty
    // space under the card; with no spare height it starts at the top.
    <section aria-labelledby="lobby-title" className="mx-auto my-auto flex w-full max-w-3xl flex-col lg:max-w-6xl">
      <div className="card-game flex flex-col overflow-hidden">
        <div aria-hidden="true" className="h-2 border-b-2 border-ink bg-reward" />
        <div className="flex flex-col gap-5 p-5 sm:p-6 lg:grid lg:grid-cols-[minmax(0,1.1fr)_minmax(0,1fr)] lg:items-start lg:gap-x-10 lg:gap-y-5 lg:p-7 [@media(max-height:40rem)]:lg:gap-y-3 [@media(max-height:40rem)]:lg:py-4">
          {/* The game that was created: its mark, the room, the options and the rule. Listen
              on the title's rows from 640px (2026-11-20), so the options and the rule have the
              card's whole width: the rule on one line on a laptop. Read after them, as before;
              on phones, under them. */}
          <div className="flex items-start gap-x-4 lg:col-span-2">
            {room.game_type === 'trivia' ? <TriviaMark /> : <QuizMark size="size-12 sm:size-14" />}
            <div className="grid min-w-0 flex-1 grid-cols-[minmax(0,1fr)] gap-x-4 gap-y-1 sm:grid-cols-[minmax(0,1fr)_auto]">
              <p className="eyebrow text-muted-foreground">{lobbyEyebrow(room)}</p>
              <h1 id="lobby-title" ref={headingRef} tabIndex={-1} className="text-2xl font-bold outline-none sm:col-start-1 sm:text-3xl">
                {isHost ? ROOM_TEXT.lobbyTitleHost : ROOM_TEXT.lobbyTitleGuest}
              </h1>
              {/* The options; with Facilitator mode (B9), who runs the session beside them:
                  shown apart from the players, never counted among them. */}
              <div className="flex flex-wrap items-center gap-x-3 gap-y-1 sm:col-span-2">
                <p className="font-semibold">{configSummary(room)}</p>
                {facilitator && (
                  // One line (2026-11-23): a long name ends in an ellipsis (read whole).
                  <p className="flex min-h-9 max-w-full min-w-0 items-center gap-x-2 rounded-full border-2 border-ink bg-ochre-surface px-3 py-0.5">
                    <Presentation aria-hidden="true" className="size-5 shrink-0" />
                    <span className="min-w-0 truncate font-semibold" title={facilitatorLine(facilitator)}>
                      {facilitatorLine(facilitator)}
                    </span>
                    <span className="shrink-0 text-base text-muted-foreground">
                      {facilitator.id === you ? 'you · ' : ''}does not play
                    </span>
                  </p>
                )}
              </div>
              <p className="text-base text-muted-foreground sm:col-span-2">{lobbyRule(room)}</p>
              <div className="mt-2 justify-self-start sm:col-start-2 sm:row-span-2 sm:row-start-1 sm:mt-0 sm:self-start">
                <ListenButton source="lobby" chunks={chunks} what="the room" />
              </div>
            </div>
          </div>

          <section aria-labelledby="players-title" className="flex min-w-0 flex-col gap-3 lg:col-start-2 lg:row-start-2">
            {/* How many are here, and the wait said plainly beside it: what is missing, or
                that the game can start. */}
            <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
              <h2 id="players-title" className="text-xl font-semibold">
                {playersCount(room)}
              </h2>
              <p
                ref={waitingRef}
                id="lobby-waiting"
                tabIndex={-1}
                className="flex min-w-0 flex-1 basis-64 items-center gap-3 rounded-xl bg-muted px-4 py-3 text-lg font-semibold outline-none focus-visible:outline-3 focus-visible:outline-ring"
              >
                {room.ready ? <Check aria-hidden="true" className="size-6 shrink-0 text-primary" /> : <WaitingDots />}
                {waiting}
              </p>
            </div>
            {/* The seats, in the order the players entered (not the order they will play: the
                game draws who starts); large screens: two by two. Every seat the same height
                (2026-11-24), whatever its name, tags or Remove. */}
            <ul className="grid auto-rows-fr grid-cols-[minmax(0,1fr)] gap-2 lg:standard-text:grid-cols-2">
              {playersOf(room).map((player, i) => (
                <PlayerRow
                  key={player.id}
                  number={i + 1}
                  player={player}
                  you={you}
                  onRemove={isHost && player.id !== you && player.role === 'player' ? () => setRemoving(player) : undefined}
                />
              ))}
              {Array.from({ length: freeSeats }, (_, i) => (
                <li
                  key={`free-${i}`}
                  className="flex min-h-14 items-center gap-3 rounded-xl border-2 border-dashed border-input px-3 py-1 text-muted-foreground"
                >
                  {/* An empty circle: the colour comes with the player. */}
                  <span aria-hidden="true" className="block size-8 shrink-0 rounded-full border-2 border-dashed border-input" />
                  {ROOM_TEXT.freeSeat}
                </li>
              ))}
            </ul>
            {/* The latest change, announced; also seen unless the wait above says the same
                (or there is none yet: then it takes no room). */}
            <p
              aria-live="polite"
              className={!announcement || announcement === waiting ? 'sr-only' : 'text-base text-muted-foreground'}
            >
              {announcement}
            </p>
            {error && (
              <p role="alert" className="flex items-start gap-2 font-semibold text-learning">
                <Info aria-hidden="true" className="mt-1 size-5 shrink-0" />
                {refusalText(error)}
              </p>
            )}
            {/* Centred under the seats (2026-11-24), as the pre-game screen's buttons. */}
            <div className="flex flex-col gap-3 sm:flex-row sm:flex-wrap sm:items-center sm:justify-center">
              {isHost && (
                <Button
                  size="touch"
                  className="w-full gap-2 aria-disabled:opacity-60 sm:w-auto sm:min-w-48"
                  // Never silently disabled: pressed too early, it points to what is missing.
                  aria-disabled={!room.ready}
                  aria-describedby="lobby-waiting"
                  onClick={() => (room.ready ? onStart() : waitingRef.current?.focus())}
                >
                  <Play aria-hidden="true" className="size-5" />
                  {ROOM_TEXT.startGame}
                </Button>
              )}
              <Button variant="outline" size="touch" className="w-full gap-2 sm:w-auto" onClick={() => setConfirming(true)}>
                <LogOut aria-hidden="true" className="size-5" />
                {isHost ? ROOM_TEXT.closeRoom : ROOM_TEXT.leaveRoom}
              </Button>
            </div>
            {isHost && <p className="text-base text-muted-foreground sm:text-center">{ROOM_TEXT.closeRoomHint}</p>}
          </section>

          <JoinPanel room={room} />
        </div>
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

// Three dots that pulse while players are awaited (still with reduced motion: the words
// say it). Decorative.
function WaitingDots() {
  return (
    <span aria-hidden="true" className="flex shrink-0 items-center gap-1">
      {[0, 1, 2].map((i) => (
        <span
          key={i}
          className="size-2 rounded-full bg-reward-foreground motion-safe:animate-pulse"
          style={{ animationDelay: `${i * 200}ms` }}
        />
      ))}
    </span>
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
  // 1-based: the order the player entered the room, which gives their colour (entryColor).
  number: number
  player: RoomPlayer
  you: number
  // The host's Remove (another player, in the lobby); absent otherwise.
  onRemove?: () => void
}

// One seat (2026-11-24): every seat the same structure and height — the player's colour
// (by the order they entered), an icon (host, connection lost, player), the name (up to
// one line, then "…"; whole in its tooltip), the tags as one compact label beside it ("you · host"),
// and the host's Remove. Nothing wraps under the name.
function PlayerRow({ number, player, you, onRemove }: PlayerRowProps) {
  const tags = playerTags(player, you)
  const away = player.presence !== 'connected'
  const yours = player.id === you
  return (
    <li
      className={cn(
        'flex min-h-14 items-center gap-x-3 rounded-xl border-2 px-3 py-1',
        yours ? 'border-primary bg-primary/5' : 'border-input bg-card',
      )}
    >
      <PlayerBadge number={number} color={entryColor(number - 1)} />
      <span
        title={player.label}
        className={cn('min-w-0 flex-1 text-lg leading-snug font-semibold', PLAYER_NAME_ONE_LINE, away && 'text-muted-foreground')}
      >
        {player.label}
      </span>
      {/* One compact label, like a selected state (filled for this device's own seat): the
          crown for the host, "You", "Connection lost" with its icon. Screen readers hear the
          tags in words ("you, host"). */}
      {tags.length > 0 && (
        <span
          className={cn(
            'inline-flex shrink-0 items-center gap-1 rounded-full border-2 px-2 py-0.5 text-base leading-snug font-semibold whitespace-nowrap',
            yours ? 'border-primary bg-primary text-primary-foreground' : 'border-input bg-card text-muted-foreground',
          )}
        >
          <span className="sr-only">{tags.join(', ')}</span>
          <span aria-hidden="true" className="inline-flex items-center gap-1">
            {player.is_host && <Crown className="size-4 shrink-0" />}
            {away && <WifiOff className="size-4 shrink-0" />}
            {[yours && ROOM_TEXT.youTag, away && ROOM_TEXT.connectionLostTag].filter(Boolean).join(' · ')}
          </span>
        </span>
      )}
      {onRemove && (
        <Button
          variant="outline"
          aria-haspopup="dialog"
          aria-label={removePlayerLabel(player.label)}
          // Two seats to a row (2026-11-24): the icon only (its name, "Remove Ana", is read
          // and shown on hover), so the player's name keeps the room; one to a row, the word too.
          title={removePlayerLabel(player.label)}
          className="h-auto min-h-11 min-w-11 shrink-0 gap-1.5 px-3 text-base lg:standard-text:px-0"
          onClick={onRemove}
        >
          <UserMinus aria-hidden="true" className="size-5" />
          <span className="lg:standard-text:sr-only">{ROOM_TEXT.remove}</span>
        </Button>
      )}
    </li>
  )
}

// The ways in: the QR (the join link), the code to type and the link itself. The text
// shows the same join link the QR encodes, room code included. From tablets: the QR
// beside the code and the link.
function JoinPanel({ room }: { room: RoomSnapshot }) {
  const [copied, setCopied] = useState(false)
  // The clipboard needs a secure context (localhost, HTTPS): not on a LAN address.
  const canCopy = typeof navigator !== 'undefined' && !!navigator.clipboard && window.isSecureContext

  return (
    <section
      aria-labelledby="join-panel-title"
      className="flex min-w-0 flex-col gap-4 rounded-2xl border-2 border-input bg-card p-5 lg:col-start-1 lg:row-start-2"
    >
      <h2 id="join-panel-title" className="text-xl font-semibold">
        {ROOM_TEXT.invitePlayers}
      </h2>
      <div className="flex flex-col items-center gap-4 text-center sm:flex-row sm:items-start sm:text-left">
        <RoomQr
          url={room.join_url}
          label={`QR code to join room ${spokenCode(room.code)}`}
          className="max-w-56 shrink-0 sm:w-44 [@media(max-height:40rem)]:lg:w-40"
        />
        <div className="flex min-w-0 flex-col items-center gap-3 sm:items-start">
          <p className="text-base">{ROOM_TEXT.scanOrEnter}</p>
          {/* The code, and beside it the way to send the link. */}
          <div className="flex flex-wrap items-center justify-center gap-x-4 gap-y-3 sm:justify-start">
            <p>
              <RoomCode code={room.code} className="font-mono text-4xl font-bold tracking-[0.2em]" />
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
          </div>
          <p className="flex flex-col text-base text-muted-foreground">
            {ROOM_TEXT.joinAt}
            <span className="font-semibold break-all text-foreground">{room.join_url}</span>
          </p>
        </div>
      </div>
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
  useAutoRead('room-started', [ROOM_TEXT.gameStartedSpoken, turnOrderSpoken(order)])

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
