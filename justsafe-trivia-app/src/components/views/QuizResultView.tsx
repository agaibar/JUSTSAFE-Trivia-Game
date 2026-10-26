import { useState } from 'react'
import { Backpack, CircleCheckBig, Lock } from 'lucide-react'
import { useAutoRead } from '@/accessibility/useAutoRead'
import ListenButton from '@/components/accessibility/ListenButton'
import { CATEGORY_ICONS, FALLBACK_CATEGORY_ICON } from '@/components/game/categoryIcons'
import PlayerBadge from '@/components/quiz/PlayerBadge'
import {
  categoryResultText,
  COMPLETE_LABEL,
  defaultPlayerName,
  encouragement,
  isMastered,
  MASTERED_MESSAGE,
  multiplayerResultSpeech,
  progressText,
  quizResultSpeech,
  RESULT_LABEL,
} from '@/components/quiz/quizText'
import { Button } from '@/components/ui/button'
import type { KitPiece, PieceState, Score } from '@/core/quiz/quizProgress'
import { shuffle, type Random } from '@/core/random'
import { useFocusOnMount } from '@/hooks/useFocusOnMount'
import { cn } from '@/lib/utils'
import type { Category, CategoryId } from '@/types/question'

export type PlayerResult = {
  id: string
  name: string
  score: Score
  // Always four: one Kit piece per JUSTSAFE category; each is that category's result.
  pieces: KitPiece[]
}

type QuizResultViewProps = {
  // One player (Single Player) or 2–4 (One device), in setup order.
  players: PlayerResult[]
  categories: Category[]
  random: Random
  onPlayAgain: () => void
  onChangeSettings: () => void
  onExit: () => void
}

// Each state differs by icon (a lock for 0 correct), border and background, plus its
// score and "Complete" when complete — never by colour alone. Categories not in the
// game are not shown on the Result.
const PIECE_STYLES: Record<Exclude<PieceState, 'not-in-game'>, { row: string; badge: string }> = {
  locked: {
    row: 'border-dashed border-input bg-muted text-muted-foreground',
    badge: 'border-dashed border-input bg-card',
  },
  'in-progress': {
    row: 'border-reward-border bg-reward-surface',
    badge: 'border-reward-border bg-card text-reward-foreground',
  },
  complete: {
    row: 'border-reward-border bg-reward-surface ring-2 ring-reward-border',
    badge: 'border-reward-border bg-reward text-foreground',
  },
}

type OrderedPiece = KitPiece & { category: Category; state: Exclude<PieceState, 'not-in-game'> }

// One player's Kit pieces, in the given category order. Only the categories of this
// game are shown; the state is carried by icon, border, background and the score, plus
// the label "Complete" when the piece is complete (no label for 0 or partial progress).
function KitPiecesList({ pieces }: { pieces: OrderedPiece[] }) {
  return (
    <ul className="flex flex-col gap-3">
      {pieces.map((p) => {
        const Icon = p.state === 'locked' ? Lock : (CATEGORY_ICONS[p.category.id] ?? FALLBACK_CATEGORY_ICON)
        const style = PIECE_STYLES[p.state]
        return (
          <li key={p.categoryId} className={cn('flex items-start gap-3 rounded-xl border-2 p-3', style.row)}>
            <span
              aria-hidden="true"
              className={cn('grid size-12 shrink-0 place-items-center rounded-lg border-2', style.badge)}
            >
              <Icon className="size-6" />
            </span>
            <div className="flex min-w-0 flex-1 flex-col gap-1">
              <div className="flex flex-wrap items-baseline justify-between gap-x-3">
                <span className="font-semibold text-foreground">{p.category.name}</span>
                <span>{categoryResultText(p)}</span>
              </div>
              {p.state === 'complete' && (
                <span className="inline-flex items-center gap-1 font-semibold">
                  <CircleCheckBig aria-hidden="true" className="size-4" />
                  {COMPLETE_LABEL}
                </span>
              )}
              {isMastered(p) && <span className="text-foreground">{MASTERED_MESSAGE}</span>}
            </div>
          </li>
        )
      })}
    </ul>
  )
}

// End of a Quiz: learning progress overall, then the Resilience Kit — the four
// categories, each one Kit piece with its own result. With several players (One
// device), one card per player in setup order: no ranking.
function QuizResultView({ players, categories, random, onPlayAgain, onChangeSettings, onExit }: QuizResultViewProps) {
  const headingRef = useFocusOnMount<HTMLHeadingElement>()
  // Random category order, fixed for this screen and the same for every player, so no
  // category is always shown first.
  const [order] = useState<CategoryId[]>(() => shuffle(categories.map((c) => c.id), random))
  // Categories not selected for this game are left out of the Result.
  const orderedPieces = (pieces: KitPiece[]): OrderedPiece[] =>
    order.flatMap((id) => {
      const piece = pieces.find((p) => p.categoryId === id)
      const category = categories.find((c) => c.id === id)
      return piece && category && piece.state !== 'not-in-game'
        ? [{ ...piece, state: piece.state, category }]
        : []
    })
  const spoken = (pieces: OrderedPiece[]) =>
    pieces.map((p) => ({ ...p, name: p.category.name, area: p.category.resilienceArea }))

  const single = players.length === 1
  const chunks = single
    ? quizResultSpeech({ score: players[0].score, pieces: spoken(orderedPieces(players[0].pieces)) })
    : multiplayerResultSpeech(
        players.map((p) => ({ name: p.name, score: p.score, pieces: spoken(orderedPieces(p.pieces)) })),
      )
  useAutoRead('result', chunks)

  return (
    <section aria-labelledby="result-title" className="flex flex-col gap-8">
      <div className="flex flex-col gap-2">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <p className="text-base font-bold tracking-wider text-muted-foreground uppercase">
            {RESULT_LABEL}
          </p>
          <ListenButton source="result" chunks={chunks} what="your results" />
        </div>
        <h1
          id="result-title"
          ref={headingRef}
          tabIndex={-1}
          className="text-3xl font-bold outline-none sm:text-4xl"
        >
          {single ? progressText(players[0].score) : 'Results'}
        </h1>
        {single && <p className="text-lg">{encouragement(players[0].score)}</p>}
      </div>

      {single ? (
        <div className="flex flex-col gap-3">
          <h2 className="flex items-center gap-2 text-lg font-semibold">
            <Backpack aria-hidden="true" className="size-5 text-primary" />
            Your Resilience Kit
          </h2>
          <KitPiecesList pieces={orderedPieces(players[0].pieces)} />
        </div>
      ) : (
        <div className="flex flex-col gap-6">
          {players.map((player, index) => {
            const number = index + 1
            return (
              <section
                key={player.id}
                aria-labelledby={`result-${player.id}`}
                className="flex flex-col gap-3 rounded-2xl border-2 border-border bg-card p-4"
              >
                <div className="flex items-center gap-3">
                  <PlayerBadge number={number} active />
                  <div className="flex min-w-0 flex-col">
                    <h2 id={`result-${player.id}`} className="text-xl font-bold [overflow-wrap:anywhere]">
                      {player.name !== defaultPlayerName(number) && (
                        <span className="sr-only">{defaultPlayerName(number)}: </span>
                      )}
                      {player.name}
                    </h2>
                    <p className="font-semibold">{progressText(player.score)}</p>
                  </div>
                </div>
                <h3 className="flex items-center gap-2 font-semibold text-muted-foreground">
                  <Backpack aria-hidden="true" className="size-5 text-primary" />
                  Resilience Kit
                </h3>
                <KitPiecesList pieces={orderedPieces(player.pieces)} />
              </section>
            )
          })}
        </div>
      )}

      <div className="flex flex-col gap-3 sm:flex-row sm:flex-wrap">
        <Button size="touch" onClick={onPlayAgain}>
          Play again
        </Button>
        <Button variant="outline" size="touch" onClick={onChangeSettings}>
          Change settings
        </Button>
        <Button variant="outline" size="touch" onClick={onExit}>
          Back to start
        </Button>
      </div>
    </section>
  )
}

export default QuizResultView
