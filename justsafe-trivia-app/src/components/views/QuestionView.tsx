import type { ReactNode } from 'react'
import { Timer } from 'lucide-react'
import { questionSpeech } from '@/accessibility/speechText'
import { useAutoRead } from '@/accessibility/useAutoRead'
import ListenButton from '@/components/accessibility/ListenButton'
import AnswerChoices from '@/components/game/AnswerChoices'
import CategoryBadge from '@/components/game/CategoryBadge'
import type { KitRewardContent } from '@/components/game/KitReward'
import ContentCard from '@/components/game/ContentCard'
import LearningPanel from '@/components/game/LearningPanel'
import QuestionPath from '@/components/game/QuestionPath'
import { waitingToAnswerText } from '@/components/trivia/triviaText'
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
  // Overrides "Correct!" / "Not quite.", e.g. "You ran out of time." (several devices).
  verdict?: string
  // Overrides "Your answer" in the recap, e.g. "Ana's answer" (several devices).
  answerLabel?: string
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
  // Several devices, on every device but the active player's: their name. The options are
  // shown, not chosen, and the learning state has no Next button.
  waitingFor?: string
  // Several devices, timed games: the time left to answer, e.g. "25 seconds left".
  timeLeft?: string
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
  waitingFor,
  timeLeft,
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

      {/* Seen, never only heard: screen readers hear it at a few moments (see RoomGame),
          not every second. */}
      {timeLeft && !confirmed && (
        <p className="flex items-center gap-2 self-start rounded-lg border-2 border-input px-3 py-1 text-lg font-semibold tabular-nums">
          <Timer aria-hidden="true" className="size-5 shrink-0" />
          {timeLeft}
        </p>
      )}

      {confirmed ? (
        <LearningPanel
          question={question}
          answer={confirmed.answer}
          reward={confirmed.reward}
          progress={progress}
          isLastQuestion={confirmed.isLastQuestion}
          nextLabel={confirmed.nextLabel}
          verdict={confirmed.verdict}
          answerLabel={confirmed.answerLabel}
          // The end of the game: everyone goes on to the results on their own device.
          waitingFor={confirmed.isLastQuestion ? undefined : waitingFor}
          onNext={onNext}
        />
      ) : waitingFor ? (
        <WatchedChoices question={question} questionNumber={questionNumber} waitingFor={waitingFor} />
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

const LETTERS = ['A', 'B', 'C', 'D']

type WatchedChoicesProps = { question: Question; questionNumber: number; waitingFor: string }

// Another player answers (several devices): the options as they see them, never
// selectable here.
function WatchedChoices({ question, questionNumber, waitingFor }: WatchedChoicesProps) {
  const waiting = waitingToAnswerText(waitingFor)
  const chunks = [...questionSpeech(question, questionNumber, undefined), waiting]
  useAutoRead('question', chunks)
  return (
    <div className="flex flex-col gap-5">
      <div className="flex flex-wrap items-center gap-3">
        <p className="min-w-[9em] flex-1 text-lg font-semibold text-muted-foreground">{waiting}</p>
        <ListenButton source="question" chunks={chunks} what="the question" />
      </div>
      <ul className="grid gap-3 md:standard-text:auto-rows-fr md:standard-text:grid-cols-2">
        {question.options.map((option, index) => (
          <li
            key={option.id}
            className="flex min-h-16 items-center gap-4 rounded-xl border-2 border-input bg-card px-4 py-3 text-lg font-medium"
          >
            <span
              aria-hidden="true"
              className="grid size-10 shrink-0 place-items-center rounded-lg border-2 border-input bg-secondary text-lg font-bold"
            >
              {LETTERS[index]}
            </span>
            <span>
              <span className="sr-only">{LETTERS[index]}: </span>
              {option.text}
            </span>
          </li>
        ))}
      </ul>
    </div>
  )
}

export default QuestionView
