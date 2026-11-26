import { useEffect, useId, useRef, useState, type CSSProperties } from 'react'
import { Check, ChevronDown, CircleCheck, CircleCheckBig, Lightbulb } from 'lucide-react'
import { CATEGORY_ICONS, FALLBACK_CATEGORY_ICON } from '@/components/game/categoryIcons'
import {
  answerVerdict,
  categoryDetailsText,
  CORRECT_ANSWER_LABEL,
  REMEMBER_LABEL,
  FILTER_ALL,
  FILTER_INCORRECT,
  FILTER_LEGEND,
  FINAL_QUESTION_LABEL,
  NO_INCORRECT,
  NO_QUESTIONS,
  pieceProgressText,
  questionLabel,
  questionsShownText,
  YOUR_ANSWER_LABEL,
} from '@/components/trivia/triviaText'
import type { TriviaCategoryStats, TriviaPiece, TriviaPieceState } from '@/core/trivia/triviaProgress'
import { cn } from '@/lib/utils'
import { filterReview, type ReviewFilter, type TriviaReviewItem } from '@/components/trivia/triviaReview'
import type { Category } from '@/types/question'
import './trivia.css'

export type { TriviaReviewItem } from '@/components/trivia/triviaReview'

type TriviaPieceReviewProps = {
  category: Category
  // One player's piece, figures and questions in this category (the same component
  // serves each player of a One device result, where a piece may be unfinished).
  piece: TriviaPiece
  stats: TriviaCategoryStats
  questions: TriviaReviewItem[]
  // Position in the Kit, for the staggered entrance.
  index: number
  // h3 on the Single Player result; h4 inside a player's card (One device).
  headingLevel?: 3 | 4
  // Controlled by the list: one piece open at a time.
  open: boolean
  onToggle: () => void
  // Large screens, in a two-column grid (Single Player result): the piece is its heading's
  // card, and its questions a card of their own under the row, across both columns.
  split?: boolean
}

// The piece's state on the result, in words: complete with a tick and "Complete";
// otherwise its parts ("1 of 2 parts", "0 of 2 parts"). The icon beside it draws the
// same state as in the game (empty, half, complete with its medal) — never colour alone.
const STATUS_STYLES: Record<TriviaPieceState, string> = {
  complete: 'text-reward-foreground',
  'in-progress': 'text-foreground',
  locked: 'text-muted-foreground',
}

// `split`, large screens: the li is no box of its own (display: contents), so its heading
// and its questions are the grid's items, each drawn as the piece's card.
const SPLIT_CARD = 'lg:rounded-xl lg:border-2 lg:border-l-8 lg:border-ink lg:bg-card lg:[border-left-color:var(--cat)]'

// A Kit piece on the result, and the entry to its questions: the piece is an accordion
// button (inside a heading, so screen readers can jump between pieces); the questions are
// rendered only while it is open, so a long game never builds them all.
function TriviaPieceReview({
  category,
  piece,
  stats,
  questions,
  index,
  headingLevel = 3,
  open,
  onToggle,
  split = false,
}: TriviaPieceReviewProps) {
  const Heading = headingLevel === 3 ? 'h3' : 'h4'
  const panelId = useId()
  const buttonRef = useRef<HTMLButtonElement>(null)
  const Icon = CATEGORY_ICONS[category.id] ?? FALLBACK_CATEGORY_ICON

  // Opening this piece may close a longer one above it: keep this piece in view (the
  // focus stays on its button).
  useEffect(() => {
    if (open) buttonRef.current?.scrollIntoView({ block: 'nearest' })
  }, [open])

  return (
    <li
      style={{ '--i': index } as CSSProperties}
      data-category={category.id}
      className={cn(
        'trivia-piece-in trivia-review-piece trivia-cat flex flex-col rounded-xl border-2 border-l-8 border-ink bg-card',
        split && 'trivia-review-split lg:contents',
      )}
    >
      <Heading className={cn(split && SPLIT_CARD)}>
        <button
          ref={buttonRef}
          type="button"
          aria-expanded={open}
          aria-controls={panelId}
          onClick={onToggle}
          // Phones (2026-11-25): a lower row, a smaller icon.
          className={cn(
            'flex min-h-16 w-full items-center gap-3 rounded-lg p-3 text-left max-sm:min-h-12 max-sm:gap-2.5 max-sm:px-2.5 max-sm:py-1.5 hover:bg-muted focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-ring',
            split && 'lg:h-full',
          )}
        >
          <span
            aria-hidden="true"
            data-state={piece.state}
            className="trivia-kit-icon relative grid size-11 shrink-0 place-items-center rounded-full max-sm:size-9"
          >
            <Icon className="relative size-6 max-sm:size-5" strokeWidth={2.25} />
            {piece.state === 'complete' && (
              <span className="absolute -right-1 -bottom-1 grid size-4.5 place-items-center rounded-full border border-reward-border bg-reward text-foreground">
                <Check className="size-3" strokeWidth={4} />
              </span>
            )}
          </span>
          <span className="flex min-w-0 flex-1 flex-col">
            <span className="font-semibold [overflow-wrap:anywhere] max-sm:leading-snug">{category.name}</span>
            {/* The state is said by the tick and the words, not by the gold alone. */}
            <span className={cn('inline-flex items-center gap-1 font-semibold max-sm:text-[0.9375rem] max-sm:leading-snug', STATUS_STYLES[piece.state])}>
              {piece.state === 'complete' && <CircleCheckBig aria-hidden="true" className="size-4 shrink-0" />}
              {pieceProgressText(piece)}
            </span>
          </span>
          <ChevronDown
            aria-hidden="true"
            className={cn('size-5 shrink-0 text-muted-foreground transition-transform', open && 'rotate-180')}
          />
        </button>
      </Heading>
      {open && (
        <div id={panelId} className={cn('border-t border-border p-3', split && `lg:col-span-2 ${SPLIT_CARD}`)}>
          <PieceQuestions stats={stats} questions={questions} />
        </div>
      )}
    </li>
  )
}

// The category's questions, with a simple filter to review the wrong answers.
function PieceQuestions({ stats, questions }: Pick<TriviaPieceReviewProps, 'stats' | 'questions'>) {
  const [filter, setFilter] = useState<ReviewFilter>('all')
  // Nothing is announced until the player uses the filter.
  const [filtered, setFiltered] = useState(false)
  const name = useId()
  const shown = filterReview(questions, filter)

  // One device: a player may not have played this category at all.
  if (questions.length === 0) return <p className="text-base text-muted-foreground">{NO_QUESTIONS}</p>

  return (
    <div className="flex flex-col gap-3">
      <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2">
        <p className="text-base text-muted-foreground">{categoryDetailsText(stats)}</p>
        <fieldset className="flex flex-wrap items-center gap-1.5 sm:gap-2">
          <legend className="sr-only">{FILTER_LEGEND}</legend>
          {/* Visible from 640px; narrower screens keep both options on one row. */}
          <span aria-hidden="true" className="hidden text-base text-muted-foreground sm:inline">
            {FILTER_LEGEND}:
          </span>
          {(
            [
              ['all', FILTER_ALL],
              ['incorrect', FILTER_INCORRECT],
            ] as const
          ).map(([value, label]) => (
            <label
              key={value}
              className={cn(
                'flex min-h-11 cursor-pointer items-center gap-1.5 rounded-full border-2 px-2.5 text-base sm:gap-2 sm:px-3 has-focus-visible:outline-3 has-focus-visible:outline-offset-2 has-focus-visible:outline-ring',
                filter === value ? 'border-primary font-semibold' : 'border-input',
              )}
            >
              <input
                type="radio"
                name={name}
                checked={filter === value}
                onChange={() => {
                  setFilter(value)
                  setFiltered(true)
                }}
                className="size-4 accent-primary focus-visible:outline-none"
              />
              {label}
            </label>
          ))}
        </fieldset>
      </div>

      {/* A short announcement when the filter changes the list (not the whole list). */}
      <p aria-live="polite" className="sr-only">
        {filtered && questionsShownText(shown.length)}
      </p>
      <div>
        {shown.length === 0 ? (
          <p className="font-semibold text-success">{NO_INCORRECT}</p>
        ) : (
          <ol className="flex flex-col gap-2">
            {shown.map((q) => (
              <li key={q.number} className="flex flex-col gap-1 rounded-lg border border-border p-3 text-base">
                <p className="text-sm font-medium text-muted-foreground">
                  {questionLabel(q.number)}
                  {q.final && ' '}
                  {q.final && (
                    <span className="ml-2 rounded-full bg-reward px-2 py-0.5 font-bold text-foreground">
                      {FINAL_QUESTION_LABEL}
                    </span>
                  )}
                </p>
                <p className="font-semibold">{q.prompt}</p>
                <p>
                  <span className="text-muted-foreground">{YOUR_ANSWER_LABEL}: </span>
                  {q.selected}
                </p>
                <p
                  className={cn(
                    'inline-flex items-center gap-1 font-semibold',
                    q.isCorrect ? 'text-success' : 'text-learning',
                  )}
                >
                  {q.isCorrect ? (
                    <CircleCheck aria-hidden="true" className="size-4 shrink-0" />
                  ) : (
                    <Lightbulb aria-hidden="true" className="size-4 shrink-0" />
                  )}
                  {answerVerdict(q.isCorrect)}
                </p>
                {q.correct && (
                  <p>
                    <span className="text-muted-foreground">{CORRECT_ANSWER_LABEL}: </span>
                    {q.correct}
                  </p>
                )}
                <p className="mt-1 border-t border-border pt-2">
                  <span className="font-semibold">{REMEMBER_LABEL}: </span>
                  {q.takeaway}
                </p>
              </li>
            ))}
          </ol>
        )}
      </div>
    </div>
  )
}

export default TriviaPieceReview
