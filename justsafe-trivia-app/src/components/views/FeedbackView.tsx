import { CircleCheck, CircleX } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { useFocusOnMount } from '@/hooks/useFocusOnMount'
import type { AnswerRecord } from '@/types/game'
import type { Question } from '@/types/question'

type FeedbackViewProps = {
  question: Question
  answer: AnswerRecord
  onContinue: () => void
}

function FeedbackView({ question, answer, onContinue }: FeedbackViewProps) {
  const headingRef = useFocusOnMount<HTMLHeadingElement>()
  const correctOption = question.options.find((o) => o.id === question.correctOptionId)
  const Icon = answer.isCorrect ? CircleCheck : CircleX

  return (
    <section aria-labelledby="feedback-title" className="flex flex-col gap-6">
      <h1
        id="feedback-title"
        ref={headingRef}
        tabIndex={-1}
        className="flex items-center gap-3 text-2xl font-semibold outline-none sm:text-3xl"
      >
        <Icon aria-hidden="true" className="size-8" />
        {answer.isCorrect ? 'Correct!' : 'Not quite.'}
      </h1>

      <p className="text-muted-foreground">{question.prompt}</p>
      {correctOption && (
        <p>
          <span className="font-medium">Correct answer: </span>
          {correctOption.text}
        </p>
      )}

      <dl className="flex flex-col gap-4">
        <div>
          <dt className="font-semibold">Why</dt>
          <dd>{question.feedback.explanation}</dd>
        </div>
        <div>
          <dt className="font-semibold">Takeaway</dt>
          <dd>{question.feedback.takeaway}</dd>
        </div>
        <div>
          <dt className="font-semibold">Resilience connection</dt>
          <dd>{question.feedback.resilienceConnection}</dd>
        </div>
      </dl>

      <Button size="touch" className="w-full sm:w-auto sm:self-start" onClick={onContinue}>
        Continue
      </Button>
    </section>
  )
}

export default FeedbackView
