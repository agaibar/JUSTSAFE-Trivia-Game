import { useEffect, useState } from 'react'
import PlayerBadge from '@/components/quiz/PlayerBadge'
import { PLAYER_NAME_ONE_LINE } from '@/components/quiz/playerNames'
import { turnOrder } from '@/core/random'
import { reducedMotion } from '@/components/trivia/motion'
import { useReorderAnimation } from '@/hooks/useReorderAnimation'
import { cn } from '@/lib/utils'
import { ROOM_TEXT, STARTS_WORD, startsText, turnOrderSpoken } from '@/multiplayer/lobbyText'
import type { PlayerColor } from '@/types/quiz'
import './gameStartIntro.css'

type IntroPlayer = { id: string; name: string; color: PlayerColor }

type GameStartIntroProps = {
  // In the order they entered the room (their colours), as in the waiting room.
  players: IntroPlayer[]
  // Who starts (index in `players`), drawn by the server.
  firstIndex: number
  onDone: () => void
}

// The moments of the transition (ms).
const SHOW_ORDER = 450
const SHOW_FIRST = 1700
const DONE = 3200

// Several devices, as the game starts (2026-11-24): a short transition over the game, on
// every device. The players appear in the order they entered the room, then glide into the
// order they play (numbered 1…4: the order of play, not of entry); then the one who starts
// is named, with their colour ("Alba starts!"). About three seconds; a tap, a click or any
// key ends it at once (the key does nothing else). Under it, the game is already in its
// normal state. Screen readers hear the turn order and who starts once (a live region);
// the picture is decorative. Reduced motion: the same steps, without movement.
function GameStartIntro({ players, firstIndex, onDone }: GameStartIntroProps) {
  const [step, setStep] = useState<'entry' | 'order' | 'first'>('entry')
  const ordered = turnOrder(players, firstIndex)
  const shown = step === 'entry' ? players : ordered
  const listRef = useReorderAnimation<HTMLOListElement>(shown.map((p) => p.id).join(' '))
  const first = ordered[0]

  useEffect(() => {
    const still = reducedMotion()
    const timers = [
      setTimeout(() => setStep('order'), still ? 0 : SHOW_ORDER),
      setTimeout(() => setStep('first'), SHOW_FIRST),
      setTimeout(onDone, DONE),
    ]
    // Any key ends it, and only that (never a press of the game's button underneath).
    const onKey = (event: KeyboardEvent) => {
      event.preventDefault()
      event.stopPropagation()
      onDone()
    }
    window.addEventListener('keydown', onKey, { capture: true })
    return () => {
      timers.forEach(clearTimeout)
      window.removeEventListener('keydown', onKey, { capture: true })
    }
  }, [onDone])

  return (
    <div
      data-game-start-intro=""
      className="game-start-intro fixed inset-0 z-40 grid place-items-center bg-background/85 p-4"
      onPointerDown={(event) => {
        event.preventDefault()
        onDone()
      }}
    >
      <p role="status" className="sr-only">
        {`${turnOrderSpoken(ordered.map((p) => p.name))} ${startsText(first.name)}`}
      </p>
      <div aria-hidden="true" className="card-game flex w-full max-w-md flex-col gap-4 p-5 sm:p-6">
        <p className="eyebrow text-muted-foreground">{ROOM_TEXT.turnOrder}</p>
        <ol ref={listRef} className="flex flex-col gap-2">
          {shown.map((player, i) => {
            const starts = step === 'first' && player.id === first.id
            return (
              <li
                key={player.id}
                data-reorder-key={player.id}
                className={cn(
                  'flex min-h-12 items-center gap-3 rounded-xl border-2 px-3 py-1 transition-colors duration-300 motion-reduce:transition-none',
                  starts ? 'game-start-first border-ink bg-reward-surface' : 'border-input bg-card',
                  step === 'first' && !starts && 'opacity-60',
                )}
              >
                {/* The position in the order of play, once it is the order of play. */}
                <span className={cn('w-4 shrink-0 text-center text-lg font-bold tabular-nums', step === 'entry' && 'invisible')}>
                  {i + 1}
                </span>
                <PlayerBadge number={i + 1} color={player.color} />
                <span title={player.name} className={cn('min-w-0 flex-1 text-lg leading-snug font-semibold', PLAYER_NAME_ONE_LINE)}>
                  {player.name}
                </span>
              </li>
            )
          })}
        </ol>
        {/* Who starts: their colour and their name, large. */}
        <p
          className={cn(
            'flex min-h-14 items-center justify-center gap-3 text-center text-2xl font-bold sm:text-3xl',
            step === 'first' ? 'game-start-starts' : 'invisible',
          )}
        >
          <PlayerBadge number={1} color={first.color} className="size-10" />
          {/* The name on one line ("…" if it must), "starts!" always whole. */}
          <span title={first.name} className={cn('min-w-0', PLAYER_NAME_ONE_LINE)}>
            {first.name}
          </span>
          <span className="shrink-0">{STARTS_WORD}</span>
        </p>
      </div>
    </div>
  )
}

export default GameStartIntro
