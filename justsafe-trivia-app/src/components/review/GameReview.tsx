import { createElement, useId, useState, type ReactNode } from 'react'
import { ChevronDown, CircleCheck, CircleX, Clock, Star } from 'lucide-react'
import { CATEGORY_COLORS, FALLBACK_CATEGORY_COLORS } from '@/components/game/categoryColors'
import { CATEGORY_ICONS, FALLBACK_CATEGORY_ICON } from '@/components/game/categoryIcons'
import PlayerBadge from '@/components/quiz/PlayerBadge'
import {
  answerVerdict,
  CORRECT_ANSWER_LABEL,
  NO_INCORRECT,
  NO_QUESTIONS,
  questionsShownText,
  REMEMBER_LABEL,
  TIMED_OUT_ANSWER,
  YOUR_ANSWER_LABEL,
} from '@/components/trivia/triviaText'
import {
  mostCorrect,
  onlyIncorrect,
  reviewOf,
  type CategoryReview,
  type PlayerReview,
} from '@/history/gameReview'
import {
  categoryResultText,
  CHOSEN_ANSWER_LABEL,
  INCORRECT_ONLY_LABEL,
  MOST_CORRECT_LABEL,
  playerResultText,
} from '@/history/historyText'
import { playerTitle, useOneOpen } from '@/components/review/reviewState'
import { FINAL_QUESTION_LABEL } from '@/components/trivia/triviaText'
import { cn } from '@/lib/utils'
import type { GameRecord, RecordedQuestion } from '@/types/gameRecord'

type HeadingLevel = 2 | 3 | 4
type HeadingTag = 'h2' | 'h3' | 'h4' | 'h5'
const tag = (level: number) => `h${Math.min(level, 5)}` as HeadingTag

type GameReviewProps = {
  record: GameRecord
  // The level of the first accordions (players, or categories in a Single Player game):
  // 3 on the Quiz result (under its h2), 4 in the Profile.
  headingLevel: HeadingLevel
}

// A game's questions and answers in the Profile: Single Player → its categories; several
// players → each player, then their categories (Player → Category → Questions, as on the
// Quiz result, whose category cards open the same CategoryQuestions). Every level is a
// closed accordion at first (a real button with aria-expanded inside a heading; its panel
// is rendered only while open), and only one item per level is open at a time: opening a
// player closes the other (and its category), opening a category closes the other.
function GameReview({ record, headingLevel }: GameReviewProps) {
  const players = reviewOf(record)
  const [openPlayer, togglePlayer] = useOneOpen()
  const best = mostCorrect(players.map((p) => ({ id: p.player.id, correct: totalOf(p).correct })))
  return players.length === 1 ? (
    <CategoryList categories={players[0].categories} level={headingLevel} chosenLabel={YOUR_ANSWER_LABEL} />
  ) : (
    <ul className="flex flex-col gap-3">
      {players.map((review) => (
        <li key={review.player.id}>
          <PlayerAccordion
            review={review}
            level={headingLevel}
            best={best === review.player.id}
            open={openPlayer === review.player.id}
            onToggle={() => togglePlayer(review.player.id)}
          />
        </li>
      ))}
    </ul>
  )
}

const totalOf = (review: PlayerReview) => ({
  answered: review.categories.reduce((sum, c) => sum + c.answered, 0),
  correct: review.categories.reduce((sum, c) => sum + c.correct, 0),
})

type AccordionProps = {
  level: number
  // The button's content: what it is and its figures.
  summary: ReactNode
  open: boolean
  onToggle: () => void
  children: () => ReactNode
  className?: string
}

// One level of the review: a heading holding the toggle button, and its panel.
function Accordion({ level, summary, open, onToggle, children, className }: AccordionProps) {
  const panelId = useId()
  return (
    <div className={cn('flex flex-col rounded-xl border-2 border-border bg-card', className)}>
      {createElement(
        tag(level),
        null,
        <button
          type="button"
          aria-expanded={open}
          aria-controls={panelId}
          onClick={onToggle}
          className="flex min-h-14 w-full items-center gap-3 rounded-lg p-3 text-left hover:bg-muted focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-ring"
        >
          <span className="flex min-w-0 flex-1 items-center gap-3">{summary}</span>
          <ChevronDown
            aria-hidden="true"
            className={cn('size-5 shrink-0 text-muted-foreground', open && 'rotate-180')}
          />
        </button>,
      )}
      {open && (
        <div id={panelId} className="border-t border-border p-3">
          {children()}
        </div>
      )}
    </div>
  )
}

type PlayerAccordionProps = {
  review: PlayerReview
  level: number
  best: boolean
  open: boolean
  onToggle: () => void
}

function PlayerAccordion({ review, level, best, open, onToggle }: PlayerAccordionProps) {
  const { answered, correct } = totalOf(review)
  return (
    <Accordion
      level={level}
      open={open}
      onToggle={onToggle}
      summary={
        <>
          <PlayerBadge number={review.number} active />
          <span className="flex min-w-0 flex-col">
            <span className="font-bold [overflow-wrap:anywhere]">{playerTitle(review.player.name, review.number)}</span>
            <span className="text-base text-muted-foreground">{playerResultText(answered, correct)}</span>
            {best && <MostCorrectTag />}
          </span>
        </>
      }
    >
      {() => <CategoryList categories={review.categories} level={level + 1} chosenLabel={CHOSEN_ANSWER_LABEL} />}
    </Accordion>
  )
}

// The player with the most correct answers (only when one is clearly ahead): a small
// tag in words, with a star, never colour alone. Not a ranking.
export function MostCorrectTag() {
  return (
    <span className="mt-1 inline-flex items-center gap-1 self-start rounded-full border-2 border-reward-border bg-reward-surface px-2 py-0.5 text-base font-semibold text-reward-foreground">
      <Star aria-hidden="true" className="size-4 shrink-0" />
      {MOST_CORRECT_LABEL}
    </span>
  )
}

// A category's icon in its own colour (white on the category colour, as on the Quiz
// result's card bands).
export function CategoryDisc({ id }: { id: CategoryReview['id'] }) {
  const Icon = CATEGORY_ICONS[id] ?? FALLBACK_CATEGORY_ICON
  const style = CATEGORY_COLORS[id] ?? FALLBACK_CATEGORY_COLORS
  return (
    <span aria-hidden="true" className={cn('grid size-10 shrink-0 place-items-center rounded-full text-white', style.band)}>
      <Icon className="size-5" />
    </span>
  )
}

type CategoryListProps = {
  categories: CategoryReview[]
  level: number
  chosenLabel: string
}

function CategoryList({ categories, level, chosenLabel }: CategoryListProps) {
  const [openCategory, toggleCategory] = useOneOpen()
  return (
    <ul className="flex flex-col gap-2">
      {categories.map((category) => (
        <li key={category.id}>
          <Accordion
            level={level}
            open={openCategory === category.id}
            onToggle={() => toggleCategory(category.id)}
            summary={
              <>
                <CategoryDisc id={category.id} />
                <span className="flex min-w-0 flex-col">
                  <span className="font-semibold [overflow-wrap:anywhere]">{category.name}</span>
                  <span className="text-base text-muted-foreground">
                    {category.answered > 0 ? categoryResultText(category.correct, category.answered) : NO_QUESTIONS}
                  </span>
                </span>
              </>
            }
          >
            {() => <CategoryQuestions category={category} chosenLabel={chosenLabel} />}
          </Accordion>
        </li>
      ))}
    </ul>
  )
}

// An open category's questions, with its own "Show incorrect answers only" (this
// category only; it appears with the questions and goes when the category closes).
// Shared by the Profile's review and the Quiz result's category cards.
export function CategoryQuestions({ category, chosenLabel }: { category: CategoryReview; chosenLabel: string }) {
  const [incorrectOnly, setIncorrectOnly] = useState(false)
  // Nothing is announced until the player uses the filter.
  const [filtered, setFiltered] = useState(false)
  return (
    <CategoryQuestionsPanel
      category={category}
      chosenLabel={chosenLabel}
      incorrectOnly={incorrectOnly}
      announce={filtered}
      onIncorrectOnly={(checked) => {
        setIncorrectOnly(checked)
        setFiltered(true)
      }}
    />
  )
}

type CategoryQuestionsPanelProps = {
  category: CategoryReview
  chosenLabel: string
  incorrectOnly: boolean
  // Say how many questions are shown (after the filter was used).
  announce: boolean
  onIncorrectOnly: (checked: boolean) => void
}

// What CategoryQuestions shows, for a given state of its filter.
export function CategoryQuestionsPanel({
  category,
  chosenLabel,
  incorrectOnly,
  announce,
  onIncorrectOnly,
}: CategoryQuestionsPanelProps) {
  const filterId = useId()
  if (category.questions.length === 0) return <p className="text-base text-muted-foreground">{NO_QUESTIONS}</p>
  const shown = incorrectOnly ? onlyIncorrect(category.questions) : category.questions
  return (
    <div className="flex flex-col gap-3">
      <div className="flex min-h-11 items-center gap-3">
        <input
          id={filterId}
          type="checkbox"
          checked={incorrectOnly}
          onChange={(e) => onIncorrectOnly(e.target.checked)}
          className="size-5 shrink-0 accent-primary focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-ring"
        />
        <label htmlFor={filterId} className="cursor-pointer font-semibold">
          {INCORRECT_ONLY_LABEL}
        </label>
      </div>
      <p aria-live="polite" className="sr-only">
        {announce && questionsShownText(shown.length)}
      </p>
      {shown.length === 0 ? (
        <p className="font-semibold text-success">{NO_INCORRECT}</p>
      ) : (
        <ol className="flex flex-col gap-3">
          {shown.map((question, index) => (
            <QuestionItem key={`${question.questionId}-${index}`} question={question} chosenLabel={chosenLabel} />
          ))}
        </ol>
      )}
    </div>
  )
}

function QuestionItem({ question, chosenLabel }: { question: RecordedQuestion; chosenLabel: string }) {
  const Verdict = question.timedOut ? Clock : question.isCorrect ? CircleCheck : CircleX
  return (
    <li className="flex flex-col gap-2 rounded-xl border-2 border-border bg-background p-3">
      {/* Trivia: the question that came with the four Kit pieces. */}
      {question.final && (
        <p className="self-start rounded-full bg-reward px-2 py-0.5 text-sm font-bold text-foreground">
          {FINAL_QUESTION_LABEL}
        </p>
      )}
      <p className="font-semibold">{question.prompt}</p>
      <ul className="flex flex-col gap-1.5">
        {question.options.map((option) => {
          const chosen = option.id === question.selectedOptionId
          const correct = option.id === question.correctOptionId
          const marked = chosen || correct
          return (
            <li
              key={option.id}
              className={cn(
                'flex flex-col rounded-lg bg-card px-3 py-1.5',
                marked ? 'border-2 border-foreground/60' : 'border border-border',
              )}
            >
              <span className={marked ? 'font-semibold' : undefined}>{option.text}</span>
              {marked && (
                <span className="flex flex-wrap gap-x-3 text-base font-semibold">
                  {chosen && <span>{chosenLabel}</span>}
                  {correct && (
                    <span className="inline-flex items-center gap-1">
                      <CircleCheck aria-hidden="true" className="size-4 shrink-0" />
                      {CORRECT_ANSWER_LABEL}
                    </span>
                  )}
                </span>
              )}
            </li>
          )
        })}
      </ul>
      <p
        className={cn(
          'inline-flex items-center gap-1.5 font-semibold',
          question.isCorrect ? 'text-success' : 'text-learning',
        )}
      >
        <Verdict aria-hidden="true" className="size-5 shrink-0" />
        {question.timedOut ? TIMED_OUT_ANSWER : answerVerdict(question.isCorrect)}
      </p>
      {question.takeaway && (
        <p className="border-t border-border pt-2">
          <span className="font-semibold">{REMEMBER_LABEL}: </span>
          {question.takeaway}
        </p>
      )}
    </li>
  )
}

export default GameReview
