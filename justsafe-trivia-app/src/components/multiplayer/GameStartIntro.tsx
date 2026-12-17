import { useEffect, useRef, useState } from 'react'
import { Dialog } from 'radix-ui'
import { DRAW_STEPS, type SoundCue } from '@/audio/cues'
import { useSoundCue } from '@/audio/useSoundCue'
import PlayerBadge from '@/components/quiz/PlayerBadge'
import { PLAYER_NAME_ONE_LINE } from '@/components/quiz/playerNames'
import { reducedMotion } from '@/components/trivia/motion'
import { useReorderAnimation } from '@/hooks/useReorderAnimation'
import { cn } from '@/lib/utils'
import { DRAW_TEXT, ROOM_TEXT, startsText, turnOrderSpoken } from '@/multiplayer/lobbyText'
import type { PlayerColor } from '@/types/quiz'
import './gameStartIntro.css'

export type IntroPlayer = { id: string; name: string; color: PlayerColor }

type GameStartIntroProps = {
  // In the order they play, as it was drawn: the first one starts. On several devices the
  // server's draw, the same everywhere; on one device the set-up's. Nothing here draws.
  order: IntroPlayer[]
  // Several devices: when the game's own time begins (server clock); the countdown ends
  // then, everywhere. Null (one device): right after this device's own countdown.
  startsAt: string | null
  // The server's clock minus this device's (ms).
  clockOffset: number
  onDone: () => void
}

// The shuffle: the moments (ms) the names change places, further apart each time so it
// slows down and is easy to follow (2026-11-26: a little slower); then the real order.
const SHUFFLES = [0, 620, 1300, 2040, 2840]
const SETTLE = 3640
// Each glide ends before the next change (a glide measured mid-flight would jump).
const GLIDE = 540
// The names glide into the real order and stop; a short pause, still; then the order
// appears all at once — the four numbers, who starts (2026-11-27). Inside REVEAL: the
// countdown keeps its moment.
const STILL = 200
const SHOW_ORDER = SETTLE + GLIDE + STILL
// The order, settled, before the countdown (one device; several devices wait for the
// server's moment, START_INTRO in backend/play/rooms.py = SETTLE + REVEAL + 3 s + margin).
const REVEAL = 1300
const COUNTDOWN = 3
// The whole draw on one device, and what a device arriving late still has time for.
export const DRAW_MS = SETTLE + REVEAL + COUNTDOWN * 1000

// The draw's sounds (2026-11-30) are heard once per game start, also if the intro is
// shown again for the same game (several devices: a reconnection remounts it, with the
// server's same start moment). Game sounds and the browser's autoplay rule as everywhere
// (useSoundCue): silent when off or not yet allowed, and nothing waits for a sound.
const heard = new Set<string>()
function playOnce(play: (cue: SoundCue) => void, game: string, moment: string, cue: SoundCue) {
  const key = `${game} ${moment}`
  if (heard.has(key)) return
  heard.add(key)
  play(cue)
}

// A different order of the same players (only seen: never the order of play).
function mixed(players: IntroPlayer[], before: IntroPlayer[]): IntroPlayer[] {
  if (players.length < 2) return players
  for (let attempt = 0; attempt < 6; attempt++) {
    const next = [...players].sort(() => Math.random() - 0.5)
    if (next.some((p, i) => p.id !== before[i]?.id)) return next
  }
  return [...before.slice(1), before[0]]
}

// As a game with several players starts (One device and several devices, Trivia and the
// Quiz alike; 2026-11-26): a modal over the screen it starts from. The players' names are
// shuffled — cards gliding with some depth — then settle into the order of play (1, 2, 3…),
// the first named ("Alba starts!"). Then a race start: 3 → 2 → 1, and the game begins by
// itself. Nothing skips it (no button, Escape does nothing). Screen readers hear the order
// and who starts once. Reduced motion: no shuffle, the order at once, the numbers still.
function GameStartIntro(props: GameStartIntroProps) {
  const contentRef = useRef<HTMLDivElement>(null)
  return (
    <Dialog.Root open>
      <Dialog.Portal>
        <Dialog.Overlay className="game-start-intro fixed inset-0 z-40 bg-foreground/55" />
        <Dialog.Content
          ref={contentRef}
          aria-describedby={undefined}
          onPointerDownOutside={(event) => event.preventDefault()}
          onEscapeKeyDown={(event) => event.preventDefault()}
          onOpenAutoFocus={(event) => {
            // Nothing to press: the dialog itself holds focus (its title is read).
            event.preventDefault()
            contentRef.current?.focus()
          }}
          data-game-start-intro=""
          className="game-start-card card-game fixed top-1/2 left-1/2 z-50 flex max-h-[calc(100svh-1.5rem)] w-[calc(100%-2rem)] max-w-lg -translate-x-1/2 -translate-y-1/2 flex-col gap-5 overflow-x-clip overflow-y-auto p-6 outline-none max-sm:gap-3 max-sm:p-4 [@media(max-height:30rem)]:max-w-2xl [@media(max-height:30rem)]:gap-2 [@media(max-height:30rem)]:py-3"
        >
          <DrawBody {...props} />
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  )
}

// What the modal shows (inside a Dialog): the shuffle, the order, then the countdown.
export function DrawBody({ order, startsAt, clockOffset, onDone }: GameStartIntroProps) {
  const still = useRef(typeof window !== 'undefined' && reducedMotion()).current
  // When the game starts, on this device's clock (several devices: the server's moment).
  const serverEnd = startsAt === null ? null : Date.parse(startsAt) - clockOffset
  // Arriving late (a slow device), or with reduced motion: the order at once.
  // (Not enough time to show the order before the countdown.)
  const late = useRef(serverEnd !== null && serverEnd - Date.now() < SHOW_ORDER + COUNTDOWN * 1000).current
  // shuffle → settling (the last glide into the real order, no numbers yet) → order.
  const [step, setStep] = useState<'shuffle' | 'settling' | 'order'>(still || late ? 'order' : 'shuffle')
  const [shown, setShown] = useState(order)
  const listRef = useReorderAnimation<HTMLOListElement>(shown.map((p) => p.id).join(' '), {
    duration: GLIDE,
    lift: true,
  })
  // The seconds of the countdown left (null: not counting yet).
  const [left, setLeft] = useState<number | null>(null)
  const first = order[0]
  const play = useSoundCue()
  // This game start: the server's moment (several devices), or this intro (one device).
  const game = useRef(startsAt ?? `local ${Math.random()}`).current

  // The shuffle, the glide into the real order, then the order shown. Each move of the
  // names has its sound step, on the same timer as the move.
  useEffect(() => {
    if (step !== 'shuffle') return
    // Four shuffles (steps 1–4), then the glide into the real order (step 5).
    const timers = SHUFFLES.slice(1).map((at, i) =>
      setTimeout(() => {
        setShown((before) => mixed(order, before))
        play(`drawStep${DRAW_STEPS[i]}`)
      }, at),
    )
    timers.push(
      setTimeout(() => {
        setShown(order)
        setStep('settling')
        play(`drawStep${DRAW_STEPS[DRAW_STEPS.length - 1]}`)
      }, SETTLE),
      setTimeout(() => setStep('order'), SHOW_ORDER),
    )
    return () => timers.forEach(clearTimeout)
    // The order never changes while it is shown.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  // From the glide into the real order: a moment to read it, then 3 → 2 → 1 to the start
  // (several devices: to the server's moment, the same everywhere), then the game. The
  // moment is fixed once, as the names settle (the order shown on the way does not move it).
  const counting = step !== 'shuffle'
  useEffect(() => {
    if (!counting) return
    const end = serverEnd ?? Date.now() + (still ? 0 : REVEAL) + COUNTDOWN * 1000
    // The game starts once: the countdown stops as it ends.
    let timer: ReturnType<typeof setInterval> | undefined
    const tick = () => {
      const ms = end - Date.now()
      if (ms <= 0) {
        clearInterval(timer)
        onDone()
      } else setLeft(ms <= COUNTDOWN * 1000 ? Math.ceil(ms / 1000) : null)
    }
    timer = setInterval(tick, 100)
    tick()
    return () => clearInterval(timer)
    // The moment is fixed once the names settle.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [counting, onDone])

  // The order shown: the draw's close (not for a device arriving too late to see the draw).
  useEffect(() => {
    if (step === 'order' && !late) playOnce(play, game, 'order', 'drawSettle')
  }, [step, late, play, game])

  // Each number of the countdown, as it appears: a pip (1: the higher one).
  useEffect(() => {
    if (left !== null) playOnce(play, game, `count ${left}`, left === 1 ? 'countdownLast' : 'countdown')
  }, [left, play, game])

  // Each new number: the whole card gives one very small beat ("it starts…"). A transform
  // only (Web Animations, on the dialog itself): its size and layout never change.
  const countRef = useRef<HTMLDivElement>(null)
  useEffect(() => {
    if (left === null || still) return
    const card = countRef.current?.closest<HTMLElement>('[data-game-start-intro]')
    card?.animate?.(
      [{ transform: 'scale(1)' }, { transform: 'scale(1.012)', offset: 0.35 }, { transform: 'scale(1)' }],
      { duration: 420, easing: 'cubic-bezier(0.2, 0.7, 0.25, 1)' },
    )
  }, [left, still])

  const settled = step === 'order'
  return (
    <>
      <div className="flex flex-col gap-0.5">
        {!settled && <p className="eyebrow text-muted-foreground">{ROOM_TEXT.turnOrder}</p>}
        <Dialog.Title className="flex min-h-10 min-w-0 items-center gap-2 text-3xl leading-tight font-black max-sm:min-h-9 max-sm:text-2xl">
          {/* Settled (2026-12-16): only "Turn order" — the list says who starts (the first
              row, lit in gold, with its "Starts" mark) — never said twice. */}
          {settled ? (
            <span className="game-start-starts">{ROOM_TEXT.turnOrder}</span>
          ) : (
            <span className="game-start-drawing">{DRAW_TEXT.drawing}</span>
          )}
        </Dialog.Title>
      </div>
      {/* Heard once, as the order settles. */}
      <p role="status" className="sr-only">
        {settled ? `${turnOrderSpoken(order.map((p) => p.name))} ${startsText(first.name)}` : ''}
      </p>
      <ol
        ref={listRef}
        aria-hidden="true"
        className="grid grid-cols-[minmax(0,1fr)] gap-2.5 [perspective:50rem] max-sm:gap-2 [@media(max-height:30rem)]:grid-cols-[repeat(2,minmax(0,1fr))]"
      >
        {shown.map((player, i) => {
          const starts = settled && i === 0
          return (
            <li
              key={player.id}
              data-reorder-key={player.id}
              className={cn(
                'flex min-h-14 items-center gap-3 rounded-2xl border-2 px-4 py-1.5 shadow-[0_4px_0_var(--ink)] transition-colors duration-300 motion-reduce:transition-none [transform-style:preserve-3d] max-sm:min-h-12 max-sm:px-3',
                starts
                  ? 'game-start-first border-reward-border bg-reward-surface shadow-[0_4px_0_var(--reward-border)] ring-2 ring-reward-border'
                  : 'border-ink bg-card',
              )}
            >
              {/* Its place in the order of play, once it is the order of play. */}
              <span
                className={cn(
                  'w-6 shrink-0 text-center text-xl font-black tabular-nums transition-opacity duration-300',
                  // All four at once, once the names have stopped (2026-11-27).
                  settled ? 'opacity-100' : 'opacity-0',
                )}
              >
                {i + 1}.
              </span>
              <PlayerBadge number={i + 1} color={player.color} className="size-9 max-sm:size-8" />
              <span
                title={player.name}
                className={cn('min-w-0 flex-1 text-xl leading-snug font-bold max-sm:text-lg', PLAYER_NAME_ONE_LINE)}
              >
                {player.name}
              </span>
              {/* Who starts: a gold mark on the first row (seen; screen readers hear it in
                  the status above). */}
              {starts && (
                <span aria-hidden="true" className="game-start-tag shrink-0 rounded-full border-2 border-ink bg-reward px-2.5 text-base font-black uppercase">
                  {DRAW_TEXT.firstTag}
                </span>
              )}
            </li>
          )
        })}
      </ol>
      {/* The race start (seen, not read every second): three lights that come on one by
          one, and the number, big. Its room is kept from the start, so nothing moves. */}
      <div ref={countRef} aria-hidden="true" className="flex h-20 items-center justify-center gap-5 max-sm:h-16 [@media(max-height:30rem)]:h-12">
        <span className="flex gap-2">
          {[3, 2, 1].map((n) => (
            <span
              key={n}
              data-on={left !== null && left <= n ? '' : undefined}
              className="game-start-light size-5 rounded-full border-2 border-ink bg-card max-sm:size-4"
            />
          ))}
        </span>
        {/* The number's own zone: a fixed width and height, 3, 2 and 1 centred in it. */}
        <span className="grid h-full w-16 shrink-0 place-items-center">
          {left !== null && (
            <span key={left} className="game-start-count text-6xl leading-none font-black tabular-nums max-sm:text-5xl [@media(max-height:30rem)]:text-4xl">
              {left}
            </span>
          )}
        </span>
        <span className="flex gap-2">
          {[1, 2, 3].map((n) => (
            <span
              key={n}
              data-on={left !== null && left <= n ? '' : undefined}
              className="game-start-light size-5 rounded-full border-2 border-ink bg-card max-sm:size-4"
            />
          ))}
        </span>
      </div>
    </>
  )
}

export default GameStartIntro
