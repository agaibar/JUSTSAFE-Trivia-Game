import { useEffect, useState, type ReactNode } from 'react'
import { CircleCheck, Timer } from 'lucide-react'
import { questionSpeech } from '@/accessibility/speechText'
import { useAutoRead } from '@/accessibility/useAutoRead'
import ListenButton from '@/components/accessibility/ListenButton'
import AnswerChoices from '@/components/game/AnswerChoices'
import CategoryBadge from '@/components/game/CategoryBadge'
import type { AutoContinue } from '@/components/game/autoContinueText'
import type { KitRewardContent } from '@/components/game/KitReward'
import ContentCard from '@/components/game/ContentCard'
import LearningPanel from '@/components/game/LearningPanel'
import QuestionPath from '@/components/game/QuestionPath'
import { timeAnnouncement, timeLeftText } from '@/components/game/timeText'
import { useCategoryScene } from '@/components/layout/sceneContext'
import { choiceOfLabel, waitingToAnswerText } from '@/components/trivia/triviaText'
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
  // When the game goes on by itself after this learning state (absent: it waits for Next).
  autoContinue?: AutoContinue
  // With game sounds: the automatic reading waits this long (a reward's sound still to
  // come, Trivia). Absent: until the verdict's sound is over.
  readingDelayMs?: number
  // false: no automatic reading as it appears (Trivia's final answer: the celebration is
  // read instead; the explanation is read when it closes).
  readOnOpen?: boolean
}

type QuestionViewProps = {
  question: Question
  category?: Category
  // The category of the full explanation (Read more), when the card shows none (Trivia
  // shows it in its own header). Defaults to `category`.
  learningCategory?: Category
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
  // The position line ("Question 3 of 10"). Trivia shows its position in the category
  // band instead.
  showPath?: boolean
  // The Quiz has no Resilience Kit: its learning state speaks of practice, not the Kit.
  withKit?: boolean
  confirmed?: ConfirmedAnswer
  // Several devices, on every device but the active player's: their name. The options are
  // shown, not chosen, and the learning state has no Next button.
  waitingFor?: string
  // Several devices, while the question is open: the option the active player has chosen
  // but not confirmed. Seen (not selectable) on the other devices; on the active player's
  // own device, the choice it starts with (e.g. after a reload). Null: none.
  selectedOptionId?: string | null
  // Timed games, while the question is open: the whole seconds left to answer (the
  // server's clock on several devices, this device's otherwise). Absent or null: no limit.
  secondsLeft?: number | null
  onAnswer: (optionId: string) => void
  // Several devices: each choice before Confirm, for the other devices to see.
  onSelect?: (optionId: string) => void
  onNext: () => void
}

// One screen per question (D-FLOW-01): Question → Select → Confirm → Learning → Next.
// The question stays on top as context; below it, the answer choices are replaced by
// the learning state. No separate Feedback or Progress screens.
function QuestionView({
  question,
  category,
  learningCategory,
  questionNumber,
  totalQuestions,
  turnLabel,
  overview,
  progress,
  hidePathProgress = false,
  showPath = true,
  withKit = true,
  confirmed,
  waitingFor,
  selectedOptionId = null,
  secondsLeft = null,
  onAnswer,
  onSelect,
  onNext,
}: QuestionViewProps) {
  const headingRef = useFocusOnMount<HTMLHeadingElement>()
  // The question's category world fills the screen behind it (V5.2), in Quiz and Trivia.
  useCategoryScene(question.categoryId)
  // After Confirm the updated progress line moves under the result.
  const progressLine = progress && !confirmed && !hidePathProgress
  const position = (showPath || progressLine) && (
    <>
      {showPath && <QuestionPath current={questionNumber} total={totalQuestions} />}
      {progressLine && <p className="text-right text-base text-muted-foreground">{progress}</p>}
    </>
  )
  // From 640px (2026-11-20), with a category on the card: the position on the card's top
  // row, beside the category, instead of a bar of its own above it (one block less, so
  // the question, its answers and Confirm fit the window).
  const positionOnCard = Boolean(category)

  return (
    <section aria-labelledby="question-prompt" className="flex flex-col gap-(--space-stack)">
      {overview}
      {/* Every part of the screen sits on a solid surface, never on the world itself. */}
      {position && (
        <div className={cn('flex flex-col gap-1 rounded-2xl bg-card px-4 py-2 shadow-ink-sm', positionOnCard && 'sm:hidden')}>
          {position}
        </div>
      )}

      <ContentCard
        label={
          category && (
            <>
              <CategoryBadge category={category} />
              {position && <div className="ml-auto hidden min-w-0 flex-col gap-1 sm:flex">{position}</div>}
            </>
          )
        }
      >
        <h1
          id="question-prompt"
          ref={headingRef}
          tabIndex={-1}
          className={cn(
            'leading-snug font-extrabold outline-none',
            // Smaller once answered, so the result needs less scrolling; on a short wide
            // window (under 50rem high), the size of the result's own headings (2026-11-20),
            // so the question stays on its line above the result and what to learn.
            // Open, on a short wide window: one step smaller (still the screen's largest
            // text), so the question, its four answers and Confirm fit the window.
            confirmed
              ? 'text-xl sm:text-2xl h-short:lg:text-xl'
              : 'text-2xl sm:text-3xl h-short:lg:text-2xl',
          )}
        >
          {/* Focus lands here: screen readers also hear whose turn it is. */}
          {turnLabel && <span className="sr-only">{turnLabel}. </span>}
          {question.prompt}
        </h1>
      </ContentCard>

      {/* The time left is announced from here; it is seen on the instruction's row, beside
          Listen (2026-11-23), so it never pushes the answers down. */}
      <TimeAnnouncer seconds={confirmed ? null : secondsLeft} />

      {/* The answers and the learning state: one paper tray over the world. */}
      <div className="@container rounded-3xl bg-background p-(--space-flow) shadow-ink-sm">
        {confirmed ? (
          <LearningPanel
            question={question}
            category={learningCategory ?? category}
            answer={confirmed.answer}
            reward={confirmed.reward}
            withKit={withKit}
            progress={progress}
            isLastQuestion={confirmed.isLastQuestion}
            nextLabel={confirmed.nextLabel}
            verdict={confirmed.verdict}
            answerLabel={confirmed.answerLabel}
            autoContinue={confirmed.autoContinue}
            readingDelayMs={confirmed.readingDelayMs}
            readOnOpen={confirmed.readOnOpen}
            // The end of the game: everyone goes on to the results on their own device.
            waitingFor={confirmed.isLastQuestion ? undefined : waitingFor}
            onNext={onNext}
          />
        ) : waitingFor ? (
          <WatchedChoices
            question={question}
            questionNumber={questionNumber}
            waitingFor={waitingFor}
            selectedId={selectedOptionId}
            timer={<TimeLeft seconds={secondsLeft} />}
          />
        ) : (
          <AnswerChoices
            question={question}
            questionNumber={questionNumber}
            totalQuestions={totalQuestions}
            intro={turnLabel && `${turnLabel}.`}
            initialSelectedId={selectedOptionId}
            onSelect={onSelect}
            onConfirm={onAnswer}
            timer={<TimeLeft seconds={secondsLeft} />}
          />
        )}
      </div>
    </section>
  )
}

// The time left: seen (TimeLeft), never only heard. Screen readers hear it at 30, 10 and
// 5 seconds, not every second.
function TimeAnnouncer({ seconds }: { seconds: number | null }) {
  // The live region starts empty and is filled a moment later: a region that appears
  // with its text is often not announced (e.g. "30 seconds left" as the question opens).
  const [ready, setReady] = useState(false)
  useEffect(() => {
    const timer = setTimeout(() => setReady(true), 0)
    return () => clearTimeout(timer)
  }, [])
  return (
    <p aria-live="assertive" className="sr-only">
      {ready ? timeAnnouncement(seconds) : ''}
    </p>
  )
}

// The time left as seen, on the instruction's row (nothing without a time limit).
function TimeLeft({ seconds }: { seconds: number | null }) {
  if (seconds === null) return null
  return (
    <p className="flex shrink-0 items-center gap-2 rounded-lg border-2 border-input bg-card px-3 py-1 text-lg font-semibold tabular-nums">
      <Timer aria-hidden="true" className="size-5 shrink-0" />
      {timeLeftText(seconds)}
    </p>
  )
}

const LETTERS = ['A', 'B', 'C', 'D']

type WatchedChoicesProps = {
  question: Question
  questionNumber: number
  waitingFor: string
  selectedId: string | null
  // The time left, beside Listen.
  timer?: ReactNode
}

// Another player answers (several devices): the options as they see them, never
// selectable here. The one they have chosen (not confirmed yet) is marked, and follows
// each change; it is only an answer once they confirm it.
function WatchedChoices({ question, questionNumber, waitingFor, selectedId, timer }: WatchedChoicesProps) {
  const waiting = waitingToAnswerText(waitingFor)
  const chunks = [...questionSpeech(question, questionNumber, undefined), waiting]
  useAutoRead('question', chunks)
  return (
    <div className="flex flex-col gap-5">
      <div className="flex flex-wrap items-center gap-3">
        <p className="min-w-[9em] flex-1 text-lg font-semibold text-muted-foreground">{waiting}</p>
        <div className="flex items-center gap-3">
          {timer}
          <ListenButton source="question" chunks={chunks} what="the question" />
        </div>
      </div>
      {/* Each row as tall as its own taller answer (as AnswerChoices). */}
      <ul className="grid gap-3 md:standard-text:grid-cols-2">
        {question.options.map((option, index) => {
          const chosen = option.id === selectedId
          return (
            <li
              key={option.id}
              data-chosen={chosen || undefined}
              className={cn(
                // The same V5.2 tiles as AnswerOption, never pressable here.
                'flex min-h-14 items-center gap-4 rounded-xl border-2 bg-card px-4 py-2.5 text-lg font-semibold shadow-[0_3px_0_var(--ink)] h-tall:min-h-16 h-tall:py-3',
                chosen ? 'border-primary bg-primary/5 ring-2 ring-primary' : 'border-ink',
              )}
            >
              <span
                aria-hidden="true"
                className={cn(
                  'grid size-10 shrink-0 place-items-center rounded-full border-2 text-lg font-black',
                  chosen ? 'border-primary bg-primary text-primary-foreground' : 'border-ink bg-card',
                )}
              >
                {LETTERS[index]}
              </span>
              <span className="flex flex-col gap-0.5">
                {chosen && (
                  <span className="inline-flex items-center gap-1 text-base font-bold text-primary">
                    <CircleCheck aria-hidden="true" className="size-5" />
                    {choiceOfLabel(waitingFor)}
                    <span className="sr-only">: </span>
                  </span>
                )}
                <span>
                  <span className="sr-only">{LETTERS[index]}: </span>
                  {option.text}
                </span>
              </span>
            </li>
          )
        })}
      </ul>
    </div>
  )
}

export default QuestionView
