import { useState } from 'react'
import { Trophy } from 'lucide-react'
import { useResultsArrival } from '@/audio/useResultsArrival'
import ListenButton from '@/components/accessibility/ListenButton'
import TriviaKitMap from '@/components/trivia/TriviaKitMap'
import TriviaPieceReview, { type TriviaReviewItem } from '@/components/trivia/TriviaPieceReview'
import {
  RESULT_KIT_COMPLETE,
  RESULT_LABEL,
  RESULT_REVIEW_TITLE,
  RESULT_TITLE,
  resultSummary,
  REVIEW_HINT,
  triviaResultSpeech,
} from '@/components/trivia/triviaText'
import ResultActions from '@/components/results/ResultActions'
import type { TriviaCategoryStats, TriviaPiece } from '@/core/trivia/triviaProgress'
import { useFocusOnMount } from '@/hooks/useFocusOnMount'
import type { Category, CategoryId } from '@/types/question'
import '@/components/trivia/trivia.css'

type TriviaResultViewProps = {
  // Every piece is complete at the end of a Trivia game. Each comes with its category's
  // figures and questions, shown only when the piece is opened.
  pieces: { category: Category; piece: TriviaPiece; stats: TriviaCategoryStats; questions: TriviaReviewItem[] }[]
  questionsPlayed: number
  // Absent: no "Play again".
  onPlayAgain?: () => void
  onChangeSettings?: () => void
  onExit: () => void
}

// The end of a Trivia game: a clean celebration of the complete Resilience Kit (V5.2):
// the Kit itself, 8 of 8 parts, with the trophy as its medal, beside the title. Gold marks
// the reward only (trophy, the Kit's core and halos, "Complete"). Each piece opens its own questions (see TriviaPieceReview), so the result
// stays short.
function TriviaResultView({ pieces, questionsPlayed, onPlayAgain, onChangeSettings, onExit }: TriviaResultViewProps) {
  const headingRef = useFocusOnMount<HTMLHeadingElement>()
  // At most one piece open at a time (short on a phone); all closed at first.
  const [openId, setOpenId] = useState<CategoryId | null>(null)
  const chunks = triviaResultSpeech({
    questions: questionsPlayed,
    pieces: pieces.map(({ category }) => ({ name: category.name })),
  })
  // "See results": the end-of-game sound (as the Quiz's results), then the reading.
  useResultsArrival(chunks)

  return (
    // One column at every size (2026-11-26, desktop back to it): the result across the
    // width, the pieces under it (two by two on large screens), then the buttons.
    <section
      aria-labelledby="trivia-result-title"
      // Everything in one screen (2026-11-26): less air between the three on large screens.
      className="mx-auto grid w-full max-w-3xl gap-6 max-lg:gap-(--m-stack) lg:max-w-6xl lg:gap-4 h-short:lg:gap-3"
    >
      {/* The Kit, complete, then the title and summary (side by side from 640px). */}
      {/* Phones (mobile review, 2026-11-24): the Kit beside the words too, a little smaller
          but whole, Listen on the eyebrow's row. */}
      <div className="card-game relative flex flex-col items-center gap-5 overflow-hidden px-4 py-6 text-center max-sm:flex-row max-sm:gap-3 max-sm:px-3 max-sm:py-3 max-sm:text-left sm:flex-row sm:gap-8 sm:px-8 sm:text-left lg:gap-6 lg:py-6 h-short:lg:py-4">
        <span aria-hidden="true" className="trivia-final-light" />
        <div aria-hidden="true" className="relative w-44 shrink-0 max-sm:w-[clamp(6.5rem,32vw,9rem)] lg:w-[clamp(9rem,14vw,13rem)]">
          <TriviaKitMap pieces={pieces} playerId="result" className="trivia-kitmap-fine block w-full" />
          {/* The trophy: the Kit's medal. */}
          <span className="trivia-celebrate absolute -right-1 -bottom-1 grid size-14 place-items-center rounded-full border-4 border-reward-border bg-reward text-foreground shadow-ink-sm max-sm:size-10 max-sm:border-3 lg:size-16">
            <Trophy className="size-7 max-sm:size-5 lg:size-8" />
          </span>
        </div>
        {/* Desktop (2026-11-26): the words take the room left beside the Kit, and the title's
            size follows it, so "Congratulations!" is never cut by the card. */}
        {/* Listen (2026-11-26): at the top right, on the eyebrow's row, at every size —
            never a line of its own. */}
        <div className="relative flex min-w-0 flex-1 flex-col items-start gap-3 max-sm:gap-1.5 lg:@container">
          <div className="flex w-full items-center justify-between gap-2">
            <p className="eyebrow text-reward-foreground">{RESULT_LABEL}</p>
            <span className="contents sm:hidden">
              <ListenButton source="result" compact chunks={chunks} what="your results" />
            </span>
            <span className="contents max-sm:hidden">
              <ListenButton source="result" chunks={chunks} what="your results" />
            </span>
          </div>
          <h1
            id="trivia-result-title"
            ref={headingRef}
            tabIndex={-1}
            // Phones (2026-11-25): its size follows the width, so it always fits beside the Kit
            // (which never shrinks for it).
            className="display-title text-4xl outline-none max-sm:text-[clamp(1.25rem,5.8vw,1.5rem)] sm:text-5xl lg:text-[min(3rem,12cqi)]"
          >
            {RESULT_TITLE}
          </h1>
          <div className="flex flex-col gap-1">
            {/* Phones (2026-11-25): said by the summary under it (and by the Kit itself), so
                for screen readers only. */}
            <p className="text-xl font-semibold max-sm:sr-only">{RESULT_KIT_COMPLETE}</p>
            <p className="text-lg text-muted-foreground max-sm:text-base max-sm:leading-snug max-sm:text-foreground">{resultSummary(pieces.length, questionsPlayed)}</p>
          </div>
        </div>
      </div>

      {/* The review, on a solid panel. */}
      <div className="card-game flex flex-col gap-3 p-4 max-sm:gap-2 max-sm:p-3 sm:p-5 lg:p-4">
        {/* For screen readers only, at every size (phones since 2026-11-25, all since
            2026-11-26): the Kit and its summary are right above, and the four pieces say
            what they are and are clearly buttons. */}
        <div className="sr-only">
          <h2>{RESULT_REVIEW_TITLE}</h2>
          <p>{REVIEW_HINT}</p>
        </div>
        {/* One column; large screens: two by two, and an opened piece's questions under its
            row, across the whole width (TriviaPieceReview `split`). */}
        <ul className="flex flex-col gap-3 max-sm:gap-2 lg:grid lg:grid-flow-row-dense lg:grid-cols-[repeat(2,minmax(0,1fr))]">
          {pieces.map(({ category, piece, stats, questions }, i) => (
            <TriviaPieceReview
              key={category.id}
              category={category}
              piece={piece}
              stats={stats}
              questions={questions}
              index={i}
              split
              open={openId === category.id}
              // Opening a piece closes the one that was open; pressing it again closes it.
              onToggle={() => setOpenId((id) => (id === category.id ? null : category.id))}
            />
          ))}
        </ul>
      </div>

      <ResultActions
        onPlayAgain={onPlayAgain}
        onChangeSettings={onChangeSettings}
        onExit={onExit}
      />
    </section>
  )
}

export default TriviaResultView
