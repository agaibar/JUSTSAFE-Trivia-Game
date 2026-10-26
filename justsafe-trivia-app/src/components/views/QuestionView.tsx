import type { ReactNode } from 'react'
import AnswerChoices from '@/components/game/AnswerChoices'
import CategoryBadge from '@/components/game/CategoryBadge'
import type { KitRewardContent } from '@/components/game/KitReward'
import ContentCard from '@/components/game/ContentCard'
import LearningPanel from '@/components/game/LearningPanel'
import QuestionPath from '@/components/game/QuestionPath'
import { useFocusOnMount } from '@/hooks/useFocusOnMount'
import { cn } from '@/lib/utils'
import type { AnswerRecord } from '@/types/game'
import type { Category, Question } from '@/types/question'

// Present once the answer is confirmed: the screen turns into its learning state.
export type ConfirmedAnswer = {
  answer: AnswerRecord
  // Kit reward earned by this answer, if any.
  reward?: KitRewardContent
  isLastQuestion: boolean
  // Label of the button to continue, e.g. "Next: Luis's turn" (default "Next question").
  nextLabel?: string
}

type QuestionViewProps = {
  question: Question
  category?: Category
  questionNumber: number
  // Absent when the game has no fixed length (Trivia: until the Kit is complete).
  totalQuestions?: number
  // Multiplayer: whose turn it is, e.g. "Ana's turn" — announced to screen readers and
  // read aloud; visually, the players overview marks the active player. Absent for one
  // player.
  turnLabel?: string
  // Multiplayer: every player's progress, with the active player highlighted.
  overview?: ReactNode
  // Learning progress so far, e.g. "3 correct of 5 questions" (absent before the
  // first answer). Updated after each resolved question; never read after every
  // question, so the round is not slowed down.
  progress?: string
  // One device: the players overview already shows every score, so the progress line
  // under the question path is left out (the learning state keeps its own).
  hidePathProgress?: boolean
  confirmed?: ConfirmedAnswer
  onAnswer: (optionId: string) => void
  onNext: () => void
}

// One screen per question (D-FLOW-01): Question → Select → Confirm → Learning → Next.
// The question stays on top as context; below it, the answer choices are replaced by
// the learning state. No separate Feedback or Progress screens.
function QuestionView({
  question,
  category,
  questionNumber,
  totalQuestions,
  turnLabel,
  overview,
  progress,
  hidePathProgress = false,
  confirmed,
  onAnswer,
  onNext,
}: QuestionViewProps) {
  const headingRef = useFocusOnMount<HTMLHeadingElement>()

  return (
    <section aria-labelledby="question-prompt" className="flex flex-col gap-5">
      {overview}
      <div className="flex flex-col gap-1">
        <QuestionPath current={questionNumber} total={totalQuestions} />
        {/* After Confirm the updated line moves under the result. */}
        {progress && !confirmed && !hidePathProgress && (
          <p className="text-right text-base text-muted-foreground">{progress}</p>
        )}
      </div>

      <ContentCard label={category && <CategoryBadge category={category} />}>
        <h1
          id="question-prompt"
          ref={headingRef}
          tabIndex={-1}
          className={cn(
            'leading-snug font-bold outline-none',
            // Smaller once answered, so the result needs less scrolling.
            confirmed ? 'text-xl sm:text-2xl' : 'text-2xl sm:text-3xl',
          )}
        >
          {/* Focus lands here: screen readers also hear whose turn it is. */}
          {turnLabel && <span className="sr-only">{turnLabel}. </span>}
          {question.prompt}
        </h1>
      </ContentCard>

      {confirmed ? (
        <LearningPanel
          question={question}
          answer={confirmed.answer}
          reward={confirmed.reward}
          progress={progress}
          isLastQuestion={confirmed.isLastQuestion}
          nextLabel={confirmed.nextLabel}
          onNext={onNext}
        />
      ) : (
        <AnswerChoices
          question={question}
          questionNumber={questionNumber}
          totalQuestions={totalQuestions}
          intro={turnLabel && `${turnLabel}.`}
          onConfirm={onAnswer}
        />
      )}
    </section>
  )
}

export default QuestionView
