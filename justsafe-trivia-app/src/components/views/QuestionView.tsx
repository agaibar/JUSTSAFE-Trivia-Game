import { UserRound } from 'lucide-react'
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
}

type QuestionViewProps = {
  question: Question
  category?: Category
  questionNumber: number
  totalQuestions: number
  // Multiplayer: whose turn it is, e.g. "Ana's turn". Absent for one player.
  turnLabel?: string
  // Learning progress so far, e.g. "3 correct of 5 questions" (absent before the
  // first answer). Updated after each resolved question; never read after every
  // question, so the round is not slowed down.
  progress?: string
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
  progress,
  confirmed,
  onAnswer,
  onNext,
}: QuestionViewProps) {
  const headingRef = useFocusOnMount<HTMLHeadingElement>()

  return (
    <section aria-labelledby="question-prompt" className="flex flex-col gap-5">
      {turnLabel && (
        <p className="flex items-center gap-2 rounded-xl border-2 border-primary bg-primary/10 px-4 py-2 text-xl font-bold">
          <UserRound aria-hidden="true" className="size-6 shrink-0 text-primary" />
          {turnLabel}
        </p>
      )}
      <div className="flex flex-col gap-1">
        <QuestionPath current={questionNumber} total={totalQuestions} />
        {/* After Confirm the updated line moves under the result. */}
        {progress && !confirmed && (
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
