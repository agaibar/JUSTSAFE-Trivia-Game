import { useState } from 'react'
import { Backpack, CircleCheckBig, Lock } from 'lucide-react'
import { useAutoRead } from '@/accessibility/useAutoRead'
import ListenButton from '@/components/accessibility/ListenButton'
import { CATEGORY_ICONS, FALLBACK_CATEGORY_ICON } from '@/components/game/categoryIcons'
import {
  categoryResultText,
  encouragement,
  isMastered,
  MASTERED_MESSAGE,
  PIECE_STATE_LABELS,
  progressText,
  quizResultSpeech,
  RESULT_LABEL,
} from '@/components/quiz/quizText'
import { Button } from '@/components/ui/button'
import type { KitPiece, PieceState, Score } from '@/core/quiz/quizProgress'
import { shuffle, type Random } from '@/core/random'
import { useFocusOnMount } from '@/hooks/useFocusOnMount'
import { cn } from '@/lib/utils'
import type { Category } from '@/types/question'

type QuizResultViewProps = {
  score: Score
  // Always four: one Kit piece per JUSTSAFE category; each is that category's result.
  pieces: KitPiece[]
  categories: Category[]
  random: Random
  onPlayAgain: () => void
  onChangeSettings: () => void
  onExit: () => void
}

// Each state differs by text, icon, border and background, never by colour alone.
// "Not in this game" (not selected) is deliberately quieter than "Not started"
// (selected, nothing correct yet), which shows a lock.
const PIECE_STYLES: Record<PieceState, { row: string; badge: string }> = {
  'not-in-game': {
    row: 'border-dotted border-input bg-transparent text-muted-foreground',
    badge: 'border-dotted border-input text-muted-foreground',
  },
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

// End of a Quiz: learning progress overall, then the Resilience Kit — the four
// categories, each one Kit piece with its own result.
function QuizResultView({
  score,
  pieces,
  categories,
  random,
  onPlayAgain,
  onChangeSettings,
  onExit,
}: QuizResultViewProps) {
  const headingRef = useFocusOnMount<HTMLHeadingElement>()
  // Random order, fixed for this screen, so no category is always shown first.
  const [ordered] = useState(() =>
    shuffle(
      pieces.flatMap((piece) => {
        const category = categories.find((c) => c.id === piece.categoryId)
        return category ? [{ ...piece, category }] : []
      }),
      random,
    ),
  )
  const chunks = quizResultSpeech({
    score,
    pieces: ordered.map((p) => ({ ...p, name: p.category.name, area: p.category.resilienceArea })),
  })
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
          {progressText(score)}
        </h1>
        <p className="text-lg">{encouragement(score)}</p>
      </div>

      <div className="flex flex-col gap-3">
        <h2 className="flex items-center gap-2 text-lg font-semibold">
          <Backpack aria-hidden="true" className="size-5 text-primary" />
          Your Resilience Kit
        </h2>
        <ul className="flex flex-col gap-3">
          {ordered.map((p) => {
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
                    <span className={cn('font-semibold', p.state !== 'not-in-game' && 'text-foreground')}>
                      {p.category.name}
                    </span>
                    {p.state !== 'not-in-game' && <span>{categoryResultText(p)}</span>}
                  </div>
                  <span className="inline-flex items-center gap-1 font-semibold">
                    {p.state === 'complete' && <CircleCheckBig aria-hidden="true" className="size-4" />}
                    {PIECE_STATE_LABELS[p.state]}
                  </span>
                  {isMastered(p) && <span className="text-foreground">{MASTERED_MESSAGE}</span>}
                </div>
              </li>
            )
          })}
        </ul>
      </div>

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
