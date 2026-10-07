import { Backpack } from 'lucide-react'
import { feedbackSpeech, rememberSpeech } from '@/accessibility/speechText'
import { useAutoRead } from '@/accessibility/useAutoRead'
import ListenButton from '@/components/accessibility/ListenButton'
import AnswerOption, { type AnswerResult } from '@/components/game/AnswerOption'
import ContentCard from '@/components/game/ContentCard'
import FeedbackCallout from '@/components/game/FeedbackCallout'
import { Button } from '@/components/ui/button'
import { useFocusOnMount } from '@/hooks/useFocusOnMount'
import type { AnswerRecord } from '@/types/game'
import type { Question } from '@/types/question'

type FeedbackViewProps = {
  question: Question
  answer: AnswerRecord
  onContinue: () => void
}

// Letters follow display order, as on the question screen.
const LETTERS = ['A', 'B', 'C', 'D']

type RecapItem = { index: number; result: AnswerResult }

function FeedbackView({ question, answer, onContinue }: FeedbackViewProps) {
  const headingRef = useFocusOnMount<HTMLHeadingElement>()
  const selectedIndex = question.options.findIndex((o) => o.id === answer.selectedOptionId)
  const correctIndex = question.options.findIndex((o) => o.id === question.correctOptionId)
  const verdict = answer.isCorrect ? 'Correct!' : 'Not quite.'
  // Automatic reading continues through the feedback; Continue (leaving) stops it.
  useAutoRead('feedback', feedbackSpeech(question, answer, verdict))

  // Only the answers that matter: the player's, plus the correct one if different.
  const recap: RecapItem[] = answer.isCorrect
    ? [{ index: selectedIndex, result: { tone: 'correct', label: 'Your answer' } }]
    : [
        { index: selectedIndex, result: { tone: 'learning', label: 'Your answer' } },
        { index: correctIndex, result: { tone: 'correct', label: 'Correct answer' } },
      ]

  return (
    <section aria-labelledby="feedback-title" className="flex flex-col gap-6">
      <FeedbackCallout variant={answer.isCorrect ? 'correct' : 'learning'}>
        <h1
          id="feedback-title"
          ref={headingRef}
          tabIndex={-1}
          className="text-2xl font-bold outline-none sm:text-3xl"
        >
          {verdict}
        </h1>
        <p className="font-medium">
          {answer.isCorrect ? 'Well done.' : 'Here is what to remember.'}
        </p>
      </FeedbackCallout>

      <ul className="flex flex-col gap-3">
        {recap
          .filter((item) => item.index >= 0)
          .map(({ index, result }) => (
            <li key={index}>
              <AnswerOption letter={LETTERS[index]} result={result}>
                {question.options[index].text}
              </AnswerOption>
            </li>
          ))}
      </ul>

      <ContentCard
        label={
          <h2 className="text-base font-bold tracking-wider text-muted-foreground uppercase">
            Remember
          </h2>
        }
        action={
          <ListenButton
            source="remember"
            chunks={rememberSpeech(question)}
            what="what to remember and why"
          />
        }
      >
        <p className="text-xl leading-snug font-semibold sm:text-2xl">
          {question.feedback.takeaway}
        </p>
      </ContentCard>

      <div className="flex flex-col gap-2">
        <h2 className="text-lg font-semibold">Why</h2>
        <p>{question.feedback.explanation}</p>
      </div>

      <div className="flex flex-col gap-2">
        <h2 className="flex items-center gap-2 text-lg font-semibold">
          <Backpack aria-hidden="true" className="size-5 text-primary" />
          Building resilience
        </h2>
        <p>{question.feedback.resilienceConnection}</p>
      </div>

      <Button size="touch" className="w-full sm:w-auto sm:self-start" onClick={onContinue}>
        Continue
      </Button>
    </section>
  )
}

export default FeedbackView
