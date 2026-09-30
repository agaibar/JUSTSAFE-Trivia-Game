import { Button } from '@/components/ui/button'
import { useFocusOnMount } from '@/hooks/useFocusOnMount'
import type { Question } from '@/types/question'

type QuestionViewProps = {
  question: Question
  questionNumber: number
  totalQuestions: number
  onAnswer: (optionId: string) => void
}

function QuestionView({ question, questionNumber, totalQuestions, onAnswer }: QuestionViewProps) {
  const headingRef = useFocusOnMount<HTMLHeadingElement>()

  return (
    <section aria-labelledby="question-prompt" className="flex flex-col gap-6">
      <p className="text-sm font-medium text-muted-foreground">
        Question {questionNumber} of {totalQuestions}
      </p>
      <h1
        id="question-prompt"
        ref={headingRef}
        tabIndex={-1}
        className="text-2xl font-semibold outline-none sm:text-3xl"
      >
        {question.prompt}
      </h1>
      <ul className="flex flex-col gap-3">
        {question.options.map((option) => (
          <li key={option.id}>
            <Button
              variant="outline"
              size="lg"
              className="h-auto min-h-12 w-full justify-start px-4 py-3 text-left text-base whitespace-normal"
              onClick={() => onAnswer(option.id)}
            >
              {option.text}
            </Button>
          </li>
        ))}
      </ul>
    </section>
  )
}

export default QuestionView
