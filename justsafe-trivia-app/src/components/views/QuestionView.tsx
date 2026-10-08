import { questionSpeech, type KitUpdate } from '@/accessibility/speechText'
import ListenButton from '@/components/accessibility/ListenButton'
import AnswerChoices from '@/components/game/AnswerChoices'
import CategoryBadge from '@/components/game/CategoryBadge'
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
  kit: KitUpdate
  isLastQuestion: boolean
}

type QuestionViewProps = {
  question: Question
  category?: Category
  questionNumber: number
  totalQuestions: number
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
  confirmed,
  onAnswer,
  onNext,
}: QuestionViewProps) {
  const headingRef = useFocusOnMount<HTMLHeadingElement>()
  const chunks = questionSpeech(question, questionNumber, totalQuestions)

  return (
    <section aria-labelledby="question-prompt" className="flex flex-col gap-5">
      <QuestionPath current={questionNumber} total={totalQuestions} />

      <ContentCard
        label={category && <CategoryBadge category={category} />}
        // After Confirm, Listen moves to the learning state; removing this one stops
        // the question's reading.
        action={
          !confirmed && <ListenButton source="question" chunks={chunks} what="the question" />
        }
      >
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
          {question.prompt}
        </h1>
      </ContentCard>

      {confirmed ? (
        <LearningPanel
          question={question}
          answer={confirmed.answer}
          kit={confirmed.kit}
          isLastQuestion={confirmed.isLastQuestion}
          onNext={onNext}
        />
      ) : (
        <AnswerChoices question={question} chunks={chunks} onConfirm={onAnswer} />
      )}
    </section>
  )
}

export default QuestionView
