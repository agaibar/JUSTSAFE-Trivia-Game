import { questionSpeech } from '@/accessibility/speechText'
import { useAutoRead } from '@/accessibility/useAutoRead'
import ListenButton from '@/components/accessibility/ListenButton'
import AnswerOption from '@/components/game/AnswerOption'
import CategoryBadge from '@/components/game/CategoryBadge'
import ContentCard from '@/components/game/ContentCard'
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
  const chunks = questionSpeech(question, questionNumber, totalQuestions)
  // The view remounts for each new question (keyed by id): one reading per question.
  useAutoRead('question', chunks)

  return (
    <section aria-labelledby="question-prompt" className="flex flex-col gap-5">
      <QuestionPath current={questionNumber} total={totalQuestions} />

      <ContentCard
        label={category && <CategoryBadge category={category} />}
        action={<ListenButton source="question" chunks={chunks} what="the question" />}
      >
        <h1
          id="question-prompt"
          ref={headingRef}
          tabIndex={-1}
          className="text-2xl leading-snug font-bold outline-none sm:text-3xl"
        >
          {question.prompt}
        </h1>
      </ContentCard>

      <p id="answer-instruction" className="font-medium text-muted-foreground">
        Choose one answer
      </p>
      <ul aria-describedby="answer-instruction" // Two columns only fit at the standard text size.
        className="grid gap-3 md:standard-text:auto-rows-fr md:standard-text:grid-cols-2">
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
