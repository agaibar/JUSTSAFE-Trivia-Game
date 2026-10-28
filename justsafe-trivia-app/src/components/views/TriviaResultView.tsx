import { useState } from 'react'
import { Backpack, Trophy } from 'lucide-react'
import { useAutoRead } from '@/accessibility/useAutoRead'
import ListenButton from '@/components/accessibility/ListenButton'
import TriviaPieceReview, { type TriviaReviewItem } from '@/components/trivia/TriviaPieceReview'
import {
  BACK_TO_START_BUTTON,
  PLAY_AGAIN_BUTTON,
  RESULT_KIT_COMPLETE,
  RESULT_LABEL,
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

// The end of a Trivia game: a clean celebration of the complete Resilience Kit. Gold
// marks the reward only (trophy, piece icons, accent, "Complete"); the cards stay
// neutral. Each piece opens its own questions (see TriviaPieceReview), so the result
// stays short.
function TriviaResultView({ pieces, questionsPlayed, onPlayAgain, onExit }: TriviaResultViewProps) {
  const headingRef = useFocusOnMount<HTMLHeadingElement>()
  // At most one piece open at a time (short on a phone); all closed at first.
  const [openId, setOpenId] = useState<CategoryId | null>(null)
  const chunks = triviaResultSpeech({
    questions: questionsPlayed,
    pieces: pieces.map(({ category }) => ({ name: category.name })),
  })
  useAutoRead('result', chunks)

  return (
    <section aria-labelledby="trivia-result-title" className="mx-auto flex w-full max-w-3xl flex-col gap-8">
      <div className="flex flex-col items-center gap-3 rounded-3xl border-2 border-border bg-card px-4 py-6 text-center">
        <span
          aria-hidden="true"
          className="trivia-celebrate grid size-20 place-items-center rounded-full border-4 border-reward-border bg-reward text-foreground shadow-md"
        >
          <Trophy className="size-10" />
        </span>
        <p className="text-base font-bold tracking-wider text-reward-foreground uppercase">{RESULT_LABEL}</p>
        <h1
          id="trivia-result-title"
          ref={headingRef}
          tabIndex={-1}
          className="text-3xl font-bold outline-none sm:text-4xl"
        >
          {RESULT_TITLE}
        </h1>
        <div className="flex flex-col gap-1">
          <p className="text-xl font-semibold">{RESULT_KIT_COMPLETE}</p>
          <p className="text-lg text-muted-foreground">{resultSummary(pieces.length, questionsPlayed)}</p>
        </div>
        <ListenButton source="result" chunks={chunks} what="your results" />
      </div>

      <div className="flex flex-col gap-3">
        <div className="flex flex-col gap-1">
          <h2 className="flex items-center gap-2 text-lg font-semibold">
            <Backpack aria-hidden="true" className="size-5 text-primary" />
            Your Resilience Kit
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

      <div className="flex flex-col gap-3 sm:flex-row sm:flex-wrap">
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
