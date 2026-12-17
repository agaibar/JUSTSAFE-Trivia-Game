import { useEffect, useState, type ReactNode } from 'react'
import { CircleCheck } from 'lucide-react'
import { useAutoRead } from '@/accessibility/useAutoRead'
import { QUESTION_TEXT } from '@/components/game/gameText'
import { answerChoicesSpeech, watchedSpeech } from '@/components/game/questionChunks'
import ListenButton from '@/components/accessibility/ListenButton'
import AnswerChoices from '@/components/game/AnswerChoices'
import { answerGridClass, threeAnswerSpacing } from '@/components/game/answerLayout'
import CategoryBadge from '@/components/game/CategoryBadge'
import type { AutoContinue } from '@/components/game/autoContinueText'
import type { KitRewardContent } from '@/components/game/KitReward'
import ContentCard from '@/components/game/ContentCard'
import HeaderTimer from '@/components/game/HeaderTimer'
import WaitingPill from '@/components/game/WaitingPill'
import LearningPanel from '@/components/game/LearningPanel'
import QuestionPath from '@/components/game/QuestionPath'
import { timeAnnouncement } from '@/components/game/timeText'
import { useCategoryScene } from '@/components/layout/sceneContext'
import { choiceOfLabel, FINAL_QUESTION_LABEL, waitingToAnswerText } from '@/components/trivia/triviaText'
import { useFocusOnMount } from '@/hooks/useFocusOnMount'
import { cn } from '@/lib/utils'
import type { AnswerRecord } from '@/types/game'
import { OPTION_LETTERS, type Category, type Question } from '@/types/question'

// Present once the answer is confirmed: the screen turns into its learning state.
export type ConfirmedAnswer = {
  answer: AnswerRecord
  // Kit reward earned by this answer, if any.
  reward?: KitRewardContent
  isLastQuestion: boolean
  // Label of the button to continue, e.g. "Next: Luis's turn" (default "Next question").
  nextLabel?: string
  // Next leads to the final question (Trivia): its button gets a gold detail.
  nextFinal?: boolean
  // Overrides "Correct!" / "Not quite.", e.g. "You ran out of time." (several devices).
  verdict?: string
  // The player's name in `verdict` ("Ana ran out of time."): it gives way on one line.
  verdictName?: string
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
  // The active player's answers so far, in order (true: correct), for the question path.
  pathResults?: boolean[]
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
  // The position line ("Question 3 of 10"). Trivia shows `positionText` instead.
  showPath?: boolean
  // Trivia (2026-12-15: its category on the question card, as the Quiz): its position
  // ("Question 3"), and whether this is the final question (a gold label by the category).
  positionText?: string
  final?: boolean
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
  // The screen shows Listen to the open question on its own header below 1024px (Trivia's
  // category band), so the card does not.
  listenOnHeader?: boolean
  // The screen shows the time left on its own header below 1024px (Trivia's category band).
  timerOnHeader?: boolean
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
  pathResults,
  turnLabel,
  overview,
  progress,
  hidePathProgress = false,
  showPath = true,
  positionText,
  final = false,
  withKit = true,
  confirmed,
  waitingFor,
  selectedOptionId = null,
  secondsLeft = null,
  onAnswer,
  onSelect,
  onNext,
  listenOnHeader = false,
  timerOnHeader = false,
}: QuestionViewProps) {
  const headingRef = useFocusOnMount<HTMLHeadingElement>()
  // Phones and tablets (2026-11-25): once answered, the result's Listen at the category's
  // right (LearningPanel puts it there), as the question's was.
  const [listenSlot, setListenSlot] = useState<HTMLDivElement | null>(null)
  // The question's category world fills the screen behind it (V5.2), in Quiz and Trivia.
  useCategoryScene(question.categoryId)
  // After Confirm the updated progress line moves under the result.
  const progressLine = progress && !confirmed && !hidePathProgress
  // Trivia's "Question 3" (positionText) is for screen readers only (2026-12-16: its place on
  // the card is Listen's): read with the question's heading.
  const position = (showPath || progressLine) && (
    <>
      {showPath && <QuestionPath current={questionNumber} total={totalQuestions} results={pathResults} />}
      {progressLine && <p className="text-right text-base text-muted-foreground max-lg:text-left max-lg:text-sm">{progress}</p>}
    </>
  )
  // From 640px (2026-11-20), with a category on the card: the position on the card's top
  // row, beside the category, instead of a bar of its own above it (one block less, so
  // the question, its answers and Confirm fit the window).
  const positionOnCard = Boolean(category)
  // Listen to the open question at the top right of the question's own card, at every size
  // (2026-12-16; phones since 2026-11-24): where a person who cannot or would not read finds
  // it first. Floated at the question's top right when the card has no category row.
  const mobileListen = !confirmed && !listenOnHeader && (
    <ListenButton
      source="question"
      compact
      chunks={
        waitingFor
          ? watchedSpeech(question, questionNumber, waitingFor)
          : answerChoicesSpeech(question, questionNumber, totalQuestions, turnLabel && `${turnLabel}.`)
      }
      what="the question"
    />
  )

  // The time left on the question's card, beside Listen, at every size (2026-12-16; phones
  // since 2026-11-25).
  const headerTimer = !confirmed && !timerOnHeader && <HeaderTimer seconds={secondsLeft} />

  return (
    // A little more air on a desktop window (2026-12-17) between the question and its answers.
    <section aria-labelledby="question-prompt" className="flex flex-col gap-(--space-stack) lg:gap-[clamp(0.75rem,2.2svh,1.5rem)] h-short:lg:gap-2.5">
      {overview}
      {/* Every part of the screen sits on a solid surface, never on the world itself. */}
      {position && (
        // With a category on the card: on its top row at every size (phones and tablets too,
        // mobile review 2026-11-24), never a bar of its own.
        <div className={cn('flex flex-col gap-1 rounded-2xl bg-card px-4 py-2 shadow-ink-sm', positionOnCard && 'hidden')}>
          {position}
        </div>
      )}

      {/* Dimmed on a device waiting for another player (index.css). */}
      <div data-dim="">
      <ContentCard
        label={
          category && (
            <>
              <CategoryBadge category={category} tight={Boolean(headerTimer) && secondsLeft !== null} />
              {final && (
                <span className="eyebrow shrink-0 rounded-full bg-reward px-2 py-0.5 text-foreground">{FINAL_QUESTION_LABEL}</span>
              )}
              {/* The Quiz's path (and the score so far): beside Listen from 1024px; below, on one
                  compact row under the category. */}
              {position && (
                <div className="flex min-w-0 flex-wrap items-center gap-x-3 gap-y-0.5 max-lg:order-last max-lg:basis-full lg:ml-auto">
                  {position}
                </div>
              )}
              {/* Listen at the card's top right, the time left beside it — never a row of
                  their own (2026-11-25; every size since 2026-12-16). */}
              {(mobileListen || headerTimer) && (
                <div
                  className={cn(
                    'ml-auto flex shrink-0 items-center gap-2',
                    position && 'lg:ml-0',
                    // Phones with the time beside it: Listen keeps its icon only (its name
                    // stays), so the category, the time and Listen keep one row (2026-11-25).
                    headerTimer && secondsLeft !== null && 'max-sm:-ml-1.5 max-sm:gap-1 max-sm:[&_button]:px-2.5 max-sm:[&_button>span]:sr-only',
                  )}
                >
                  {headerTimer}
                  {mobileListen}
                </div>
              )}
              {confirmed && <div ref={setListenSlot} className="ml-auto shrink-0 lg:hidden" />}
            </>
          )
        }
      >
        {/* Phones and tablets (mobile review, 2026-11-24): Listen on the question it reads, at
            its top right — the question flows around it, so it never takes a row. */}
        <div className="max-lg:flow-root">
        {(mobileListen || headerTimer) && !category && (
          <div className="float-right -mt-1 -mr-1 mb-1 ml-2 flex items-center gap-2">
            {headerTimer}
            {mobileListen}
          </div>
        )}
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
            // Phones: one step smaller (still the screen's largest text, 2026-11-24).
            confirmed
              ? 'text-xl max-sm:text-lg sm:text-2xl h-short:lg:text-xl'
              : 'text-2xl max-sm:text-xl sm:text-3xl h-short:lg:text-2xl',
          )}
        >
          {/* Focus lands here: screen readers also hear whose turn it is. */}
          {turnLabel && <span className="sr-only">{turnLabel}. </span>}
          {positionText && <span className="sr-only">{positionText}. </span>}
          {question.prompt}
        </h1>
        </div>
      </ContentCard>
      </div>

      {/* The time left is announced from here; it is seen on the instruction's row, beside
          Listen (2026-11-23), so it never pushes the answers down. */}
      <TimeAnnouncer seconds={confirmed ? null : secondsLeft} />

      {/* No tray behind the answers nor the learning state (2026-12-15/16): each answer, the
          verdict, Remember, the reward and Next are cards of their own on the world, and the
          few words around them (instruction, wait, time) sit on small surfaces. The container
          is still what the learning state's two columns measure. */}
      <div className="@container">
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
            nextFinal={confirmed.nextFinal}
            verdict={confirmed.verdict}
            verdictName={confirmed.verdictName}
            answerLabel={confirmed.answerLabel}
            autoContinue={confirmed.autoContinue}
            readingDelayMs={confirmed.readingDelayMs}
            readOnOpen={confirmed.readOnOpen}
            listenSlot={category ? listenSlot : null}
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

type WatchedChoicesProps = {
  question: Question
  questionNumber: number
  waitingFor: string
  selectedId: string | null
}

// Another player answers (several devices): the options as they see them, never
// selectable here. The one they have chosen (not confirmed yet) is marked, and follows
// each change; it is only an answer once they confirm it.
function WatchedChoices({ question, questionNumber, waitingFor, selectedId }: WatchedChoicesProps) {
  const waiting = waitingToAnswerText(waitingFor)
  const chunks = watchedSpeech(question, questionNumber, waitingFor)
  const spacing = threeAnswerSpacing(question.options.length)
  useAutoRead('question', chunks)
  return (
    // The wait (2026-12-16): the screen's one waiting message, between the question and the
    // answers — where the active player's device shows nothing — never a row above the
    // question. Listen and the time left are on the question's card.
    <div className="flex flex-col gap-(--space-choices) max-lg:gap-3">
      <WaitingPill text={waiting} name={waitingFor} className="self-start" />
      {/* Each row as tall as its own taller answer; two or three answers one under the
          other: the same layout as AnswerChoices (answerLayout, 2026-11-26). */}
      <ul data-dim="" className={cn(answerGridClass(question.options.length), spacing.grid)}>
        {question.options.map((option, index) => {
          const chosen = option.id === selectedId
          return (
            <li
              key={option.id}
              data-chosen={chosen || undefined}
              className={cn(
                // The same V5.2 tiles as AnswerOption, never pressable here.
                'relative flex min-h-14 items-center gap-4 rounded-xl border-2 bg-card px-4 py-2.5 text-lg leading-snug font-semibold shadow-[0_3px_0_var(--ink)] h-tall:min-h-16 h-tall:py-3',
                // Phones: as the answers on the active player's device (AnswerOption).
                'max-sm:min-h-12 max-sm:gap-3 max-sm:px-3 max-sm:py-1.5 max-sm:h-tall:min-h-12 max-sm:h-tall:py-1.5',
                spacing.tile,
                // Solid (2026-12-16): never the world through the text.
                chosen ? 'border-primary bg-[color-mix(in_oklab,var(--primary)_10%,var(--card))] ring-2 ring-primary' : 'border-ink',
              )}
            >
              <span
                aria-hidden="true"
                className={cn(
                  'grid size-10 shrink-0 place-items-center rounded-full border-2 text-lg font-black max-sm:size-9',
                  chosen ? 'border-primary bg-primary text-primary-foreground' : 'border-ink bg-card',
                )}
              >
                {OPTION_LETTERS[index]}
              </span>
              <span className="min-w-0 [overflow-wrap:anywhere]">
                {chosen && <span className="sr-only">{choiceOfLabel(waitingFor)}: </span>}
                <span className="sr-only">{OPTION_LETTERS[index]}: </span>
                {option.text}
              </span>
              {/* Their choice (2026-11-26): "✓ Selected" on the tile's top edge, exactly as
                  on their device (AnswerOption) — never their name; the tile keeps its
                  height. Chosen, not confirmed: it says nothing about right or wrong. */}
              {chosen && (
                <span
                  aria-hidden="true"
                  className="absolute top-0 right-4 inline-flex -translate-y-1/2 items-center gap-1 rounded-full border-2 border-primary bg-card px-2 text-sm leading-tight font-bold text-primary"
                >
                  <CircleCheck className="size-4 shrink-0" />
                  {QUESTION_TEXT.selected}
                </span>
              )}
            </li>
          )
        })}
      </ul>
    </div>
  )
}

export default QuestionView
