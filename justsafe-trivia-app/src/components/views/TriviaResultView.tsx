import { useState } from 'react'
import { Backpack, Trophy } from 'lucide-react'
import { useResultsArrival } from '@/audio/useResultsArrival'
import ListenButton from '@/components/accessibility/ListenButton'
import TriviaKitMap from '@/components/trivia/TriviaKitMap'
import TriviaPieceReview, { type TriviaReviewItem } from '@/components/trivia/TriviaPieceReview'
import {
  BACK_TO_START_BUTTON,
  PLAY_AGAIN_BUTTON,
  RESULT_KIT_COMPLETE,
  RESULT_LABEL,
  RESULT_REVIEW_TITLE,
  RESULT_TITLE,
  resultSummary,
  REVIEW_HINT,
  triviaResultSpeech,
} from '@/components/trivia/triviaText'
import { Button } from '@/components/ui/button'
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
  onExit: () => void
}

// The end of a Trivia game: a clean celebration of the complete Resilience Kit (V5.2):
// the Kit itself, 8 of 8 parts, with the trophy as its medal, beside the title. Gold marks
// the reward only (trophy, the Kit's core and halos, "Complete"). Each piece opens its own questions (see TriviaPieceReview), so the result
// stays short.
function TriviaResultView({ pieces, questionsPlayed, onPlayAgain, onExit }: TriviaResultViewProps) {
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
    // Large screens: the result and the buttons on the left, the review beside them (in
    // the reading order: result, review, buttons), so nothing waits below the fold.
    <section
      aria-labelledby="trivia-result-title"
      className="mx-auto grid w-full max-w-3xl gap-6 lg:max-w-6xl lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)] lg:items-start lg:gap-x-8"
    >
      {/* The Kit, complete, then the title and summary (side by side from 640px). */}
      <div className="card-game relative flex flex-col items-center gap-5 overflow-hidden px-4 py-6 text-center sm:flex-row sm:gap-8 sm:px-8 sm:text-left lg:py-8">
        <span aria-hidden="true" className="trivia-final-light" />
        <div aria-hidden="true" className="relative w-44 shrink-0 lg:w-52">
          <TriviaKitMap pieces={pieces} playerId="result" className="block w-full" />
          {/* The trophy: the Kit's medal. */}
          <span className="trivia-celebrate absolute -right-1 -bottom-1 grid size-14 place-items-center rounded-full border-4 border-reward-border bg-reward text-foreground shadow-ink-sm lg:size-16">
            <Trophy className="size-7 lg:size-8" />
          </span>
        </div>
        <div className="relative flex flex-col items-center gap-3 sm:items-start">
          <p className="eyebrow text-reward-foreground">{RESULT_LABEL}</p>
          <h1
            id="trivia-result-title"
            ref={headingRef}
            tabIndex={-1}
            className="display-title text-4xl outline-none sm:text-5xl"
          >
            {RESULT_TITLE}
          </h1>
          <div className="flex flex-col gap-1">
            <p className="text-xl font-semibold">{RESULT_KIT_COMPLETE}</p>
            <p className="text-lg text-muted-foreground">{resultSummary(pieces.length, questionsPlayed)}</p>
          </div>
          <ListenButton source="result" chunks={chunks} what="your results" />
        </div>
      </div>

      {/* The review, on a solid panel. */}
      <div className="card-game flex flex-col gap-3 p-4 sm:p-5 lg:col-start-2 lg:row-span-2 lg:row-start-1">
        <div className="flex flex-col gap-1">
          <h2 className="flex items-center gap-2 text-lg font-semibold">
            <Backpack aria-hidden="true" className="size-5 text-primary" />
            {RESULT_REVIEW_TITLE}
          </h2>
          <p className="text-base text-muted-foreground">{REVIEW_HINT}</p>
        </div>
        {/* One column: an opened piece shows its questions at full width below it. */}
        <ul className="flex flex-col gap-3">
          {pieces.map(({ category, piece, stats, questions }, i) => (
            <TriviaPieceReview
              key={category.id}
              category={category}
              piece={piece}
              stats={stats}
              questions={questions}
              index={i}
              open={openId === category.id}
              // Opening a piece closes the one that was open; pressing it again closes it.
              onToggle={() => setOpenId((id) => (id === category.id ? null : category.id))}
            />
          ))}
        </ul>
      </div>

      <div className="flex flex-col gap-3 sm:flex-row sm:flex-wrap lg:col-start-1 lg:row-start-2">
        {onPlayAgain && (
          <Button size="touch" onClick={onPlayAgain}>
            {PLAY_AGAIN_BUTTON}
          </Button>
        )}
        <Button variant={onPlayAgain ? 'outline' : 'default'} size="touch" onClick={onExit}>
          {BACK_TO_START_BUTTON}
        </Button>
      </div>
    </section>
  )
}

export default TriviaResultView
