import { useEffect, useRef } from 'react'
import { Backpack, ShieldCheck } from 'lucide-react'
import { useAccessibility } from '@/accessibility/accessibilityContext'
import { learningSpeech } from '@/accessibility/speechText'
import { useAutoRead } from '@/accessibility/useAutoRead'
import { afterCue } from '@/audio/cues'
import { useSoundCue } from '@/audio/useSoundCue'
import ListenButton from '@/components/accessibility/ListenButton'
import { waitingToContinueText } from '@/components/trivia/triviaText'
import AnswerOption, { type AnswerResult } from '@/components/game/AnswerOption'
import AutoContinueNote from '@/components/game/AutoContinueNote'
import type { AutoContinue } from '@/components/game/autoContinueText'
import ContentCard from '@/components/game/ContentCard'
import FeedbackCallout from '@/components/game/FeedbackCallout'
import KitReward, { type KitRewardContent } from '@/components/game/KitReward'
import { Button } from '@/components/ui/button'
import type { AnswerRecord } from '@/types/game'
import type { Question } from '@/types/question'
import { LEARNING_TEXT } from '@/components/game/gameText'

type LearningPanelProps = {
  question: Question
  answer: AnswerRecord
  // Kit reward after a correct answer (absent after a wrong one).
  reward?: KitRewardContent
  // Games with a Resilience Kit (Trivia) say how the answer builds resilience; the Quiz
  // has no Kit, so the same content is presented as practical information.
  withKit?: boolean
  // Learning progress including this answer, e.g. "3 correct of 5 questions".
  progress?: string
  isLastQuestion: boolean
  // Overrides "Next question", e.g. "Next: Luis's turn" (not on the last question).
  nextLabel?: string
  // Overrides "Correct!" / "Not quite.", e.g. "You ran out of time." (several devices).
  verdict?: string
  // Overrides "Your answer", e.g. "Ana's answer" (several devices).
  answerLabel?: string
  // Several devices, on every device but the active player's: their name, waited for
  // instead of the Next button.
  waitingFor?: string
  // The game goes on by itself after this learning state (absent: it waits for Next).
  autoContinue?: AutoContinue
  // With game sounds, the automatic reading waits this long (default: the verdict's sound).
  readingDelayMs?: number
  // false: not read automatically when it appears (the end-of-game celebration is read over
  // it); it is read when that closes ("Back to the explanation").
  readOnOpen?: boolean
  onNext: () => void
}


// Letters follow display order, as on the question screen.
const LETTERS = ['A', 'B', 'C', 'D']

type RecapItem = { index: number; result: AnswerResult }

// The question screen after "Confirm answer" (D-FLOW-01): what happened, the correct
// answer, what to remember and why, how it builds resilience (in practice, in the
// Quiz), and the Kit reward.
function LearningPanel({
  question,
  answer,
  reward,
  withKit = true,
  progress,
  isLastQuestion,
  nextLabel = LEARNING_TEXT.nextQuestion,
  verdict: verdictText,
  answerLabel = LEARNING_TEXT.yourAnswer,
  waitingFor,
  autoContinue,
  readingDelayMs,
  readOnOpen = true,
  onNext,
}: LearningPanelProps) {
  const nextRef = useRef<HTMLButtonElement>(null)
  const sectionRef = useRef<HTMLElement>(null)
  const verdictRef = useRef<HTMLHeadingElement>(null)
  const recapRef = useRef<HTMLUListElement>(null)
  const selectedIndex = question.options.findIndex((o) => o.id === answer.selectedOptionId)
  const correctIndex = question.options.findIndex((o) => o.id === question.correctOptionId)
  const verdict = verdictText ?? (answer.isCorrect ? LEARNING_TEXT.correct : LEARNING_TEXT.notQuite)
  const connectionHeading = withKit ? LEARNING_TEXT.buildingResilience : LEARNING_TEXT.inPractice
  const ConnectionIcon = withKit ? Backpack : ShieldCheck
  const chunks = learningSpeech(question, answer, verdict, reward && [reward.title, reward.detail], connectionHeading)
  // The verdict's sound as the learning state appears (correct, a learning moment, or out
  // of time), then its automatic reading, a moment later so the two do not overlap.
  const play = useSoundCue()
  const { settings } = useAccessibility()
  // No option chosen: the time ran out.
  const cue = answer.selectedOptionId === null ? 'timeout' : answer.isCorrect ? 'correct' : 'learning'
  useEffect(() => {
    play(cue)
    // Once, as the learning state appears.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])
  // Mounted on Confirm: one automatic reading of the learning state, once the game's
  // sounds are over (never over them); Next stops it.
  useAutoRead('feedback', chunks, settings.gameSounds ? (readingDelayMs ?? afterCue(cue)) : 0, { initial: readOnOpen })

  // Tell keyboard and screen-reader users the answer was evaluated: focus the verdict.
  // Keep the question in view when the result (verdict and answers) still fits below
  // it; otherwise bring the verdict to the top, so the result needs no scrolling.
  useEffect(() => {
    const [section, verdictEl, recap] = [sectionRef.current, verdictRef.current, recapRef.current]
    if (!section || !verdictEl || !recap) return
    verdictEl.focus({ preventScroll: true })
    if (recap.getBoundingClientRect().bottom + window.scrollY <= window.innerHeight) {
      window.scrollTo({ top: 0 })
    } else {
      section.scrollIntoView({ block: 'start' })
    }
  }, [])

  // Only the answers that matter: the player's, plus the correct one if different.
  const recap: RecapItem[] = answer.isCorrect
    ? [{ index: selectedIndex, result: { tone: 'correct', label: answerLabel } }]
    : [
        { index: selectedIndex, result: { tone: 'learning', label: answerLabel } },
        { index: correctIndex, result: { tone: 'correct', label: LEARNING_TEXT.correctAnswer } },
      ]

  return (
    // One column where it is narrow; from 48rem of its own width (a container query: the
    // answer tray), two — the result (verdict, answers, Kit reward, Next) on the left, what
    // to learn (Remember, why, resilience) on the right — in the same reading order.
    <section
      ref={sectionRef}
      aria-labelledby="verdict"
      className="flex scroll-mt-4 flex-col gap-[clamp(0.75rem,1.8svh,1.25rem)] @3xl:grid @3xl:grid-cols-[minmax(0,0.9fr)_minmax(0,1.1fr)] @3xl:items-start @3xl:gap-x-6"
    >
      <div className="@3xl:col-start-1 @3xl:row-start-1">
        <FeedbackCallout variant={answer.isCorrect ? 'correct' : 'learning'}>
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h2
              id="verdict"
              ref={verdictRef}
              tabIndex={-1}
              className="text-2xl font-black tracking-tight outline-none sm:text-3xl"
            >
              {verdict}
            </h2>
            <div className="ml-auto">
              <ListenButton source="feedback" chunks={chunks} what="the result and what to learn" />
            </div>
          </div>
          {progress && <p className="font-medium text-foreground">{progress}</p>}
        </FeedbackCallout>
      </div>

      <ul ref={recapRef} className="flex flex-col gap-3 @3xl:col-start-1 @3xl:row-start-2">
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

      {/* The key message and its explanation read as one unit. */}
      <div className="@3xl:col-start-2 @3xl:row-span-3 @3xl:row-start-1">
        <ContentCard
          label={
            <h2 className="eyebrow text-muted-foreground">
              {LEARNING_TEXT.remember}
            </h2>
          }
        >
          <p className="text-xl leading-snug font-bold sm:text-2xl">
            {question.feedback.takeaway}
          </p>
          <div className="flex flex-col gap-1">
            <h3 className="text-lg font-semibold">{LEARNING_TEXT.why}</h3>
            <p>{question.feedback.explanation}</p>
          </div>
        </ContentCard>
      </div>

      {/* How this builds resilience, then the Kit reward for a correct answer (beside the
          result in two columns: it is the result's reward). */}
      <div className="flex flex-col gap-3 @3xl:col-start-2 @3xl:row-start-4">
        <h2 className="flex items-center gap-2 text-lg font-bold">
          <ConnectionIcon aria-hidden="true" className="size-5 text-primary" />
          {connectionHeading}
        </h2>
        <p>{question.feedback.resilienceConnection}</p>
      </div>
      {reward && (
        <div className="@3xl:col-start-1 @3xl:row-start-3">
          <KitReward {...reward} />
        </div>
      )}

      <div className="flex flex-col gap-3 @3xl:col-start-1 @3xl:row-start-4 @3xl:flex-row @3xl:flex-wrap @3xl:items-center @3xl:gap-x-5">
        {waitingFor ? (
          <p className="text-lg font-semibold text-muted-foreground">{waitingToContinueText(waitingFor)}</p>
        ) : (
          <Button ref={nextRef} size="touch" className="w-full sm:w-auto sm:self-start" onClick={onNext}>
            {isLastQuestion ? LEARNING_TEXT.seeResults : nextLabel}
          </Button>
        )}
        {/* Staying removes the line and its button: the focus goes to Next. */}
        {autoContinue && <AutoContinueNote autoContinue={autoContinue} onStayed={() => nextRef.current?.focus()} />}
      </div>
    </section>
  )
}

export default LearningPanel
