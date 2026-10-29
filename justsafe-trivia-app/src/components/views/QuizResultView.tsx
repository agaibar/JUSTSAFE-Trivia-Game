import { useState } from 'react'
import { CircleCheckBig } from 'lucide-react'
import { useAutoRead } from '@/accessibility/useAutoRead'
import ListenButton from '@/components/accessibility/ListenButton'
import { CATEGORY_COLORS, FALLBACK_CATEGORY_COLORS } from '@/components/game/categoryColors'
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
  RESULTS_BY_CATEGORY,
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
  // One result per JUSTSAFE category (quizProgress still calls them pieces; the Quiz
  // has no Kit and shows them only as the score in each category).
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

type CategoryResult = KitPiece & { category: Category; state: Exclude<PieceState, 'not-in-game'> }

// One category's result, in its V5.2 identity (colour band, icon on a white disc, as on
// the question screen): "2 / 3 correct" in large type and one mark per question (filled
// in the category colour for each correct answer), then "All correct" when every answer
// was right. The name and the score are always written: colour is never the only cue.
function CategoryResultCard({ result }: { result: CategoryResult }) {
  const { category, correct, total } = result
  const Icon = CATEGORY_ICONS[category.id] ?? FALLBACK_CATEGORY_ICON
  const style = CATEGORY_COLORS[category.id] ?? FALLBACK_CATEGORY_COLORS
  return (
    <li className="flex flex-col overflow-hidden rounded-2xl border-2 border-ink bg-card shadow-[0_3px_0_var(--ink)]">
      <div className={cn('flex items-center gap-3 px-3 py-2', style.band)}>
        <span aria-hidden="true" className={cn('grid size-9 shrink-0 place-items-center rounded-full bg-card', style.text)}>
          <Icon className="size-5" />
        </span>
        <h3 className="min-w-0 text-lg font-bold text-white [overflow-wrap:anywhere]">{category.name}</h3>
      </div>
      <div className="flex flex-1 flex-col gap-3 p-4">
        <p className="flex flex-wrap items-baseline gap-x-2">
          <span aria-hidden="true" className="display-title text-4xl tabular-nums">
            {correct}
            <span className="text-2xl text-muted-foreground"> / {total}</span>
          </span>
          <span aria-hidden="true" className="text-lg font-semibold">
            correct
          </span>
          <span className="sr-only">{categoryResultText(result)}</span>
        </p>
        <ol aria-hidden="true" className="flex flex-wrap gap-1.5">
          {Array.from({ length: total }, (_, i) => (
            <li
              key={i}
              className={cn('h-3 min-w-6 flex-1 rounded-full border-2 border-ink', i < correct ? style.filled : style.pale)}
            />
          ))}
        </ol>
        {result.state === 'complete' && (
          <p className="inline-flex items-center gap-1.5 font-bold">
            <CircleCheckBig aria-hidden="true" className="size-5 text-success" />
            {COMPLETE_LABEL}
          </p>
        )}
        {isMastered(result) && <p>{MASTERED_MESSAGE}</p>}
      </div>
    </li>
  )
}

function CategoryResults({ results }: { results: CategoryResult[] }) {
  return (
    <ul className="grid gap-4 sm:grid-cols-2">
      {results.map((result) => (
        <CategoryResultCard key={result.categoryId} result={result} />
      ))}
    </ul>
  )
}

// End of a Quiz (a climate literacy quiz, not a Kit game): the score overall, then the
// score in each category of the game. With several players (One device), one card per
// player in setup order: no ranking.
function QuizResultView({ players, categories, random, onPlayAgain, onChangeSettings, onExit }: QuizResultViewProps) {
  const headingRef = useFocusOnMount<HTMLHeadingElement>()
  // Random category order, fixed for this screen and the same for every player, so no
  // category is always shown first.
  const [order] = useState<CategoryId[]>(() => shuffle(categories.map((c) => c.id), random))
  // Categories not selected for this game are left out of the Result.
  const ordered = (pieces: KitPiece[]): CategoryResult[] =>
    order.flatMap((id) => {
      const piece = pieces.find((p) => p.categoryId === id)
      const category = categories.find((c) => c.id === id)
      return piece && category && piece.state !== 'not-in-game'
        ? [{ ...piece, state: piece.state, category }]
        : []
    })
  const spoken = (results: CategoryResult[]) =>
    results.map((r) => ({ ...r, name: r.category.name, area: r.category.resilienceArea }))

  const single = players.length === 1
  const chunks = single
    ? quizResultSpeech({ score: players[0].score, pieces: spoken(ordered(players[0].pieces)) })
    : multiplayerResultSpeech(players.map((p) => ({ name: p.name, score: p.score, pieces: spoken(ordered(p.pieces)) })))
  useAutoRead('result', chunks)

  return (
    <section aria-labelledby="result-title" className="flex flex-col gap-8">
      <div className="card-game flex flex-col gap-3 px-5 py-6 sm:px-8">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <p className="eyebrow text-muted-foreground">{RESULT_LABEL}</p>
          <ListenButton source="result" chunks={chunks} what="your results" />
        </div>
        <h1 id="result-title" ref={headingRef} tabIndex={-1} className="display-title text-4xl outline-none sm:text-5xl">
          {single ? progressText(players[0].score) : 'Results'}
        </h1>
        {single && <p className="text-xl">{encouragement(players[0].score)}</p>}
      </div>

      {single ? (
        <div className="flex flex-col gap-4">
          <h2 className="text-xl font-bold">{RESULTS_BY_CATEGORY}</h2>
          <CategoryResults results={ordered(players[0].pieces)} />
        </div>
      ) : (
        <div className="flex flex-col gap-6">
          {players.map((player, index) => {
            const number = index + 1
            return (
              <section
                key={player.id}
                aria-labelledby={`result-${player.id}`}
                className="card-game flex flex-col gap-4 p-4 sm:p-5"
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
                <p className="eyebrow text-muted-foreground">{RESULTS_BY_CATEGORY}</p>
                <CategoryResults results={ordered(player.pieces)} />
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
