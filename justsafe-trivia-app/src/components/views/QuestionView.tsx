import AnswerOption from '@/components/game/AnswerOption'
import CategoryBadge from '@/components/game/CategoryBadge'
import QuestionPath from '@/components/game/QuestionPath'
import { useFocusOnMount } from '@/hooks/useFocusOnMount'
import type { Category, Question } from '@/types/question'

type QuestionViewProps = {
  question: Question
  category?: Category
  questionNumber: number
  totalQuestions: number
  onAnswer: (optionId: string) => void
}

// Letters follow display order, independent of the option ids in content.
const LETTERS = ['A', 'B', 'C', 'D']

function QuestionView({
  question,
  category,
  questionNumber,
  totalQuestions,
  onAnswer,
}: QuestionViewProps) {
  const headingRef = useFocusOnMount<HTMLHeadingElement>()

  return (
    <section aria-labelledby="question-prompt" className="flex flex-col gap-5">
      <QuestionPath current={questionNumber} total={totalQuestions} />

      <div className="flex flex-col gap-4 rounded-2xl border border-border bg-card p-5 shadow-xs sm:p-6">
        {/* Right side of this row is kept free for a future read-aloud control. */}
        <div className="flex min-h-11 items-center justify-between gap-3">
          {category && <CategoryBadge category={category} />}
        </div>
        <h1
          id="question-prompt"
          ref={headingRef}
          tabIndex={-1}
          className="text-2xl leading-snug font-bold outline-none sm:text-3xl"
        >
          {question.prompt}
        </h1>
      </div>

      <p id="answer-instruction" className="font-medium text-muted-foreground">
        Choose one answer
      </p>
      <ul aria-describedby="answer-instruction" className="grid gap-3 md:auto-rows-fr md:grid-cols-2">
        {question.options.map((option, index) => (
          <li key={option.id}>
            <AnswerOption letter={LETTERS[index]} onSelect={() => onAnswer(option.id)}>
              {option.text}
            </AnswerOption>
          </li>
        ))}
      </ul>
    </section>
  )
}

export default QuestionView
