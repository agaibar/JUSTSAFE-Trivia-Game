import { useEffect, useId, useRef, useState } from 'react'
import { ChevronDown, CircleCheckBig, Star } from 'lucide-react'
import { useResultsArrival } from '@/audio/useResultsArrival'
import ListenButton from '@/components/accessibility/ListenButton'
import { CATEGORY_COLORS, FALLBACK_CATEGORY_COLORS } from '@/components/game/categoryColors'
import { CATEGORY_ICONS, FALLBACK_CATEGORY_ICON } from '@/components/game/categoryIcons'
import { CategoryQuestions, MostCorrectTag } from '@/components/review/GameReview'
import { AchievementMark, ResultPlayerCard, ResultPlayersGrid } from '@/components/results/ResultPlayers'
import { useOneOpen } from '@/components/review/reviewState'
import { YOUR_ANSWER_LABEL } from '@/components/trivia/triviaText'
import {
  categoryResultText,
  CHANCE_TO_LEARN,
  COMPLETE_LABEL,
  encouragement,
  encouragementShort,
  multiplayerResultSpeech,
  progressText,
  QUIZ_RESULT_TEXT,
  quizResultSpeech,
  RESULT_LABEL,
  RESULTS_BY_CATEGORY,
} from '@/components/quiz/quizText'
import ResultActions from '@/components/results/ResultActions'
import type { KitPiece, PieceState, Score } from '@/core/quiz/quizProgress'
import { shuffle, type Random } from '@/core/random'
import { mostCorrect, reviewOf, type CategoryReview } from '@/history/gameReview'
import {
  CHOSEN_ANSWER_LABEL,
  OPEN_CATEGORY_HINT,
  OPEN_PLAYER_HINT,
  SEE_ANSWERS,
} from '@/history/historyText'
import { useFocusOnMount } from '@/hooks/useFocusOnMount'
import { cn } from '@/lib/utils'
import type { GameRecord } from '@/types/gameRecord'
import type { Category, CategoryId } from '@/types/question'
import type { PlayerColor } from '@/types/quiz'

export type PlayerResult = {
  id: string
  name: string
  // One device: the player's identity colour for the game.
  color?: PlayerColor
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
  // The game as recorded on this device: each category card opens its questions.
  review: GameRecord | null
  // Absent on several devices (the room's game is over: each player goes back to start).
  onPlayAgain?: () => void
  onChangeSettings?: () => void
  onExit: () => void
}


type CategoryResult = KitPiece & {
  category: Category
  state: Exclude<PieceState, 'not-in-game'>
  // This player's questions in the category, from the game's record.
  review?: CategoryReview
}

// One category's result, in its V5.2 identity (colour band, icon on a white disc, as on
// the question screen): "2 / 3 correct" in large type and one mark per question (filled
// in the category colour for each correct answer), with a green tick beside the score
// when every answer was right (said as "all correct" to screen readers): the same rows in
// every card, so the cards stay alike. The name and the score are always written: colour
// is never the only cue.
// The card is also the way into its questions: its band is a real button (aria-expanded,
// inside the heading) that opens them in the card itself, with their own filter. One
// card open at a time (CategoryResults).
type CategoryResultCardProps = {
  result: CategoryResult
  chosenLabel: string
  open: boolean
  // One card under another (while one is open): the score and its marks share a row.
  linear: boolean
  onToggle: () => void
}

function CategoryResultCard({ result, chosenLabel, open, linear, onToggle }: CategoryResultCardProps) {
  const { category, correct, total, review } = result
  const panelId = useId()
  const resultText =
    result.state === 'complete'
      ? `${categoryResultText(result)}, ${COMPLETE_LABEL.toLowerCase()}`
      : categoryResultText(result)
  // Opening a card puts the list in one column: when its band ends up low on the screen
  // (or above it), it is brought near the top, its questions under it.
  const bandRef = useRef<HTMLHeadingElement>(null)
  useEffect(() => {
    const band = bandRef.current
    if (!open || !band?.scrollIntoView) return
    const { top } = band.getBoundingClientRect()
    if (top < 0 || top > window.innerHeight * 0.4) band.scrollIntoView({ block: 'start' })
  }, [open])
  const Icon = CATEGORY_ICONS[category.id] ?? FALLBACK_CATEGORY_ICON
  const style = CATEGORY_COLORS[category.id] ?? FALLBACK_CATEGORY_COLORS
  // Phones, every card closed (mobile review, 2026-11-25): the cards two by two — each
  // band with the icon and the chevron on its first row and the name under them, across
  // the card (whole words, never cut).
  const tile = !linear
  const name = (
    <>
      <span aria-hidden="true" className={cn('grid size-9 shrink-0 place-items-center rounded-full bg-card', tile && 'max-sm:size-8', style.text)}>
        <Icon className="size-5" />
      </span>
      <span
        className={cn(
          'min-w-0 flex-1 basis-[7em] text-lg font-bold text-white [overflow-wrap:anywhere] max-sm:basis-auto max-sm:[overflow-wrap:normal]',
          // 2026-11-25: one step smaller on the tile, so every name ("Extreme Weather") keeps
          // one line from 360px; the four tiles stay the same height (auto-rows-fr).
          tile && 'max-sm:col-span-full max-sm:row-start-2 max-sm:text-base max-sm:leading-tight',
        )}
      >
        {category.name}
      </span>
    </>
  )
  return (
    <li className="flex flex-col overflow-hidden rounded-2xl border-2 border-ink bg-card shadow-[0_3px_0_var(--ink)]">
      <h3 ref={bandRef} className={cn(style.band, 'scroll-mt-4')}>
        {review ? (
          <button
            type="button"
            aria-expanded={open}
            aria-controls={panelId}
            onClick={onToggle}
            // Wraps: with large text on a phone, "See answers" moves under the name instead
            // of squeezing it.
            // Phones (mobile review, 2026-11-24): one row — "See answers" said by the chevron
            // (and aria-expanded), so the name keeps its words whole.
            className={cn(
              'flex min-h-14 w-full flex-wrap items-center gap-x-3 gap-y-1 px-3 py-2 text-left max-sm:min-h-12 max-sm:flex-nowrap max-sm:py-1.5 focus-visible:outline-3 focus-visible:-outline-offset-4 focus-visible:outline-white',
              tile && 'max-sm:grid max-sm:h-full max-sm:grid-cols-[auto_1fr_auto] max-sm:content-start max-sm:gap-x-2 max-sm:px-2.5 max-sm:pt-2 max-sm:pb-2',
            )}
          >
            {name}
            <span className="sr-only">, {resultText}</span>
            <span className={cn('ml-auto inline-flex shrink-0 items-center gap-1', tile && 'max-sm:col-start-3 max-sm:row-start-1')}>
              {/* The band opens: said by aria-expanded, so shown only, and only while closed. */}
              {!open && (
                <span aria-hidden="true" className="text-base font-semibold text-white underline underline-offset-4 max-sm:hidden">
                  {SEE_ANSWERS}
                </span>
              )}
              <ChevronDown
                aria-hidden="true"
                className={cn('size-6 shrink-0 text-white', open && 'rotate-180')}
              />
            </span>
          </button>
        ) : (
          <span className={cn('flex items-center gap-3 px-3 py-2', tile && 'max-sm:grid max-sm:grid-cols-[auto_1fr] max-sm:gap-x-2 max-sm:gap-y-1 max-sm:px-2.5')}>{name}</span>
        )}
      </h3>
      <div className={cn('flex flex-1 flex-wrap items-center gap-x-5 gap-y-3 p-4 max-sm:gap-x-3 max-sm:gap-y-2 max-sm:px-3 max-sm:py-2', !linear && 'content-start max-sm:px-2.5')}>
        <p className={cn('flex flex-wrap items-baseline gap-x-2 gap-y-1', tile && 'max-sm:gap-x-1.5')}>
          <span aria-hidden="true" className="display-title text-4xl tabular-nums max-sm:text-2xl">
            {correct}
            <span className="text-2xl text-muted-foreground"> / {total}</span>
          </span>
          <span aria-hidden="true" className={cn('text-lg font-semibold', tile && 'max-sm:text-base')}>
            correct
          </span>
          {/* Said with the button when there is one. */}
          {!review && <span className="sr-only">{resultText}</span>}
          {/* Every answer right: the green tick only (written for screen readers). */}
          {result.state === 'complete' && (
            <CircleCheckBig aria-hidden="true" className={cn('size-6 self-center text-success', tile && 'max-sm:size-5')} />
          )}
        </p>
        <ol aria-hidden="true" className={cn('flex flex-wrap gap-1.5', linear ? 'min-w-40 flex-1 max-sm:min-w-28' : 'basis-full max-sm:min-w-28 max-sm:flex-1 max-sm:basis-0')}>
          {Array.from({ length: total }, (_, i) => (
            <li
              key={i}
              className={cn('h-3 min-w-6 flex-1 rounded-full border-2 border-ink', i < correct ? style.filled : style.pale)}
            />
          ))}
        </ol>
      </div>
      {review && open && (
        <div id={panelId} className="border-t-2 border-ink p-3 sm:p-4">
          <CategoryQuestions category={review} chosenLabel={chosenLabel} />
        </div>
      )}
    </li>
  )
}

// Closed, the categories are a grid of alike cards (two columns from tablets, all in one
// row on large screens where they fit — 2026-11-19 — the cards of a row as tall as each
// other). While one is open (reviewing its answers), they stand one under another in the
// same order: the open card has the full width for its questions, the others stay short
// rows around it.
function CategoryResults({ results, chosenLabel }: { results: CategoryResult[]; chosenLabel: string }) {
  const [openCategory, toggleCategory] = useOneOpen()
  const linear = openCategory !== null
  return (
    <ul className={cn('grid gap-4 max-sm:gap-2.5', !linear && 'max-sm:auto-rows-fr max-sm:grid-cols-2 sm:grid-cols-2 lg:grid-cols-[repeat(auto-fit,minmax(14rem,1fr))]')}>
      {results.map((result) => (
        <CategoryResultCard
          key={result.categoryId}
          result={result}
          chosenLabel={chosenLabel}
          open={openCategory === result.categoryId}
          linear={linear}
          onToggle={() => toggleCategory(result.categoryId)}
        />
      ))}
    </ul>
  )
}

type PlayerResultCardProps = {
  player: PlayerResult
  number: number
  best: boolean
  results: CategoryResult[]
  open: boolean
  onToggle: () => void
}

// One player of a One device result (2026-11-23): a compact card (ResultPlayerCard) with
// the nickname, "Most correct answers" for the player clearly ahead, the score and a small
// mark per category in its colour, and the button that opens their category cards. One
// player open at a time, so four players never make a long page.
function PlayerResultCard({ player, number, best, results, open, onToggle }: PlayerResultCardProps) {
  const { correct, answered } = player.score
  return (
    <ResultPlayerCard
      number={number}
      name={player.name}
      color={player.color}
      headingLevel={2}
      tags={best ? <MostCorrectTag /> : undefined}
      // Phones and tablets (2026-11-25): only the star, right after the name.
      nameMark={best ? <AchievementMark icon={Star} /> : undefined}
      open={open}
      onToggle={onToggle}
      // Phones and tablets (2026-11-25): the score at the right of the name, quieter.
      bandEnd={
        <span className="text-base font-semibold text-muted-foreground tabular-nums">
          <span className="font-bold text-foreground">{correct}</span> / {answered} correct
        </span>
      }
      summary={
        // The score and the categories on one row beside the button where the card allows
        // (2026-11-23: the four cards and the buttons fit a laptop's window).
        <div className="flex flex-wrap items-center gap-x-3 gap-y-2">
          <span className="sr-only lg:hidden">{progressText(player.score)}</span>
          {/* Phones and tablets: in the band instead (bandEnd). */}
          <p className="flex items-baseline gap-1.5 max-lg:hidden">
            <span aria-hidden="true" className="display-title text-2xl tabular-nums">
              {correct}
              <span className="text-lg text-muted-foreground"> / {answered}</span>
            </span>
            <span aria-hidden="true" className="text-base font-semibold">
              correct
            </span>
            <span className="sr-only">{progressText(player.score)}</span>
          </p>
          {/* Each category's score, in its colour and icon (the words are in the cards). */}
          <ul aria-hidden="true" className="flex flex-wrap gap-1">
            {results.map((result) => {
              const Icon = CATEGORY_ICONS[result.categoryId] ?? FALLBACK_CATEGORY_ICON
              const style = CATEGORY_COLORS[result.categoryId] ?? FALLBACK_CATEGORY_COLORS
              return (
                <li
                  key={result.categoryId}
                  // Phones (2026-11-25): a little smaller, so the four stay on one row with the
                  // button.
                  className="inline-flex items-center gap-1 rounded-full border-2 border-ink bg-card py-0.5 pr-1.5 pl-0.5 text-base font-semibold tabular-nums max-sm:gap-0.5 max-sm:border-[1.5px] max-sm:pr-1 max-sm:text-sm"
                >
                  <span className={cn('grid size-6 place-items-center rounded-full text-white max-sm:size-5', style.band)}>
                    <Icon className="size-3.5" />
                  </span>
                  {result.correct}/{result.total}
                </li>
              )
            })}
          </ul>
        </div>
      }
    >
      {() => (
        <div className="flex flex-col gap-3">
          <p className="eyebrow text-muted-foreground">{RESULTS_BY_CATEGORY}</p>
          <CategoryResults results={results} chosenLabel={CHOSEN_ANSWER_LABEL} />
        </div>
      )}
    </ResultPlayerCard>
  )
}

// End of a Quiz (a climate literacy quiz, not a Kit game): the score overall, then the
// score in each category of the game, whose cards open the questions and answers. With
// several players (One device), one row per player from the most correct answers to the
// fewest (equal scores keep setup order) — information only: each player keeps their
// number, no positions or medals; the player clearly ahead marked "Most correct answers".
function QuizResultView({
  players,
  categories,
  random,
  review,
  onPlayAgain,
  onChangeSettings,
  onExit,
}: QuizResultViewProps) {
  const headingRef = useFocusOnMount<HTMLHeadingElement>()
  // Random category order, fixed for this screen and the same for every player, so no
  // category is always shown first.
  const [order] = useState<CategoryId[]>(() => shuffle(categories.map((c) => c.id), random))
  // Categories not selected for this game are left out of the Result.
  // Each player's questions by category, from the game's record (the Profile's model).
  const reviews = review ? reviewOf(review) : []
  const ordered = (pieces: KitPiece[], playerId?: string): CategoryResult[] =>
    order.flatMap((id) => {
      const piece = pieces.find((p) => p.categoryId === id)
      const category = categories.find((c) => c.id === id)
      const questions = reviews.find((r) => r.player.id === playerId)?.categories.find((c) => c.id === id)
      return piece && category && piece.state !== 'not-in-game'
        ? [{ ...piece, state: piece.state, category, review: questions }]
        : []
    })
  const spoken = (results: CategoryResult[]) =>
    results.map((r) => ({ ...r, name: r.category.name, area: r.category.resilienceArea }))

  const single = players.length === 1
  // Most correct answers first; a stable sort keeps setup order between equal scores.
  const sorted = [...players].sort((a, b) => b.score.correct - a.score.correct)
  const [openPlayer, togglePlayer] = useOneOpen()
  const best = single ? null : mostCorrect(players.map((p) => ({ id: p.id, correct: p.score.correct })))
  const chunks = single
    ? quizResultSpeech({ score: players[0].score, pieces: spoken(ordered(players[0].pieces)) })
    : multiplayerResultSpeech(sorted.map((p) => ({ name: p.name, score: p.score, pieces: spoken(ordered(p.pieces)) })))
  // The end of the game: its sound, then the results read aloud (if on), a moment later.
  useResultsArrival(chunks)

  return (
    // Several players (2026-11-23): narrower, so the header and the 2 × 2 players are seen
    // together. A laptop's window (h-short): a little less air between the parts.
    <section
      aria-labelledby="result-title"
      className={cn('flex flex-col gap-6 max-lg:gap-4 max-sm:gap-3 lg:gap-5 h-short:lg:gap-4', !single && 'mx-auto w-full max-w-7xl')}
    >
      {/* A thin JUSTSAFE ochre band (the "Most correct answers" gold) warms the header;
          decorative only, the card's text is unchanged. */}
      <div className="card-game flex flex-col overflow-hidden">
        <div aria-hidden="true" className="h-2 border-b-2 border-ink bg-reward" />
        {/* Large screens (2026-11-23): Listen at the right of the eyebrow and the title, not
            on a row of its own, so the players (or the categories) and the buttons fit the
            window. */}
        {/* Phones (mobile review, 2026-11-24): less air; Listen stays on the eyebrow's row. */}
        {/* Phones and tablets with several players (2026-11-25): Listen at the right of the
            eyebrow and the title too (as on large screens), never a row of its own. */}
        <div
          className={cn(
            'flex flex-col gap-3 px-5 py-5 max-lg:gap-1 max-sm:px-4 max-sm:py-2.5 sm:px-8 lg:grid lg:grid-cols-[minmax(0,1fr)_auto] lg:gap-x-6 lg:gap-y-1 lg:py-3 h-short:lg:gap-y-0 h-short:lg:py-2',
            !single && 'max-lg:grid max-lg:grid-cols-[minmax(0,1fr)_auto] max-lg:gap-x-3 max-lg:gap-y-0.5 max-sm:py-2',
          )}
        >
          <div className={cn('flex flex-wrap items-center justify-between gap-3 lg:contents', !single && 'max-lg:contents')}>
            <p className="eyebrow text-reward-foreground max-lg:col-start-1 max-lg:row-start-1 lg:col-start-1 lg:row-start-1">{RESULT_LABEL}</p>
            <div className={cn('max-lg:col-start-2 max-lg:row-span-2 max-lg:row-start-1 max-lg:self-center lg:col-start-2 lg:row-span-2 lg:row-start-1 lg:self-center', single && 'max-lg:hidden')}>
              <span className="contents lg:hidden">
                <ListenButton source="result" compact chunks={chunks} what="your results" />
              </span>
              <span className="contents max-lg:hidden">
                <ListenButton source="result" chunks={chunks} what="your results" />
              </span>
            </div>
          </div>
          {/* Large screens (2026-11-20): the line under the title beside it, so the
              categories and the buttons fit the window. */}
          <div className={cn('flex flex-col gap-3 max-lg:gap-0.5 lg:col-start-1 lg:row-start-2 lg:flex-row lg:flex-wrap lg:items-baseline lg:gap-x-6 lg:gap-y-1', !single && 'max-lg:contents')}>
            {/* Phones (2026-11-25): "12 correct of 15 questions" on one line — the size follows
                the width. */}
            <h1 id="result-title" ref={headingRef} tabIndex={-1} className="display-title text-4xl outline-none max-sm:text-[clamp(1.375rem,6.6vw,1.875rem)] sm:text-5xl max-lg:col-start-1 max-lg:row-start-2">
              {single ? progressText(players[0].score) : QUIZ_RESULT_TEXT.results}
            </h1>
            {single ? (
              <>
                <p className="text-xl max-lg:hidden">{encouragement(players[0].score)}</p>
                <p className="text-lg max-sm:text-base lg:hidden">{encouragementShort(players[0].score)}</p>
              </>
            ) : (
              <p className="text-lg text-muted-foreground max-lg:col-span-2 max-lg:row-start-3 max-sm:text-base">{CHANCE_TO_LEARN}</p>
            )}
          </div>
        </div>
      </div>

      {single ? (
        <div className="flex flex-col gap-4 h-short:lg:gap-3">
          {/* Large screens: the hint beside its heading (2026-11-23), a line less. */}
          {/* Phones and tablets (2026-11-25): Listen at the right of the heading. */}
          <div className="flex flex-col gap-1 max-lg:flex-row max-lg:flex-wrap max-lg:items-center max-lg:gap-x-3 lg:flex-row lg:flex-wrap lg:items-baseline lg:gap-x-4">
            <h2 className="text-xl font-bold">{RESULTS_BY_CATEGORY}</h2>
            <span className="ml-auto lg:hidden">
              <ListenButton source="result" compact chunks={chunks} what="your results" />
            </span>
            {/* Phones: for screen readers only — each category is clearly a button. */}
            <p className="text-base text-muted-foreground max-sm:sr-only sm:max-lg:basis-full">{OPEN_CATEGORY_HINT}</p>
          </div>
          <CategoryResults results={ordered(players[0].pieces, players[0].id)} chosenLabel={YOUR_ANSWER_LABEL} />
        </div>
      ) : (
        <div className="flex flex-col gap-3">
          {/* Phones and tablets: for screen readers only — each card is clearly a button. */}
          <p className="text-base text-muted-foreground max-lg:sr-only">{OPEN_PLAYER_HINT}</p>
          <ResultPlayersGrid uniform={openPlayer === null}>
            {sorted.map((player) => (
              <PlayerResultCard
                key={player.id}
                player={player}
                number={players.indexOf(player) + 1}
                best={best === player.id}
                results={ordered(player.pieces, player.id)}
                open={openPlayer === player.id}
                onToggle={() => togglePlayer(player.id)}
              />
            ))}
          </ResultPlayersGrid>
        </div>
      )}

      <ResultActions onPlayAgain={onPlayAgain} onChangeSettings={onChangeSettings} onExit={onExit} />
    </section>
  )
}

export default QuizResultView
