import { useEffect, useRef, useState, useSyncExternalStore } from 'react'
import { createPortal } from 'react-dom'
import { Backpack, BookOpen, ChevronRight, ShieldCheck, Sparkles } from 'lucide-react'
import { useAccessibility } from '@/accessibility/accessibilityContext'
import { learningSpeech } from '@/accessibility/speechText'
import { useAutoRead } from '@/accessibility/useAutoRead'
import { afterCue } from '@/audio/cues'
import { useSoundCue } from '@/audio/useSoundCue'
import ListenButton from '@/components/accessibility/ListenButton'
import { waitingToContinueText } from '@/components/trivia/triviaText'
import NameText from '@/components/game/NameText'
import WaitingPill from '@/components/game/WaitingPill'
import AnswerOption, { type AnswerResult } from '@/components/game/AnswerOption'
import AutoContinueNote from '@/components/game/AutoContinueNote'
import type { AutoContinue } from '@/components/game/autoContinueText'
import ContentCard from '@/components/game/ContentCard'
import StickyAction from '@/components/game/StickyAction'
import FeedbackCallout from '@/components/game/FeedbackCallout'
import ExplanationDialog from '@/components/game/ExplanationDialog'
import { hasMoreToRead } from '@/services/feedbackText'
import KitReward, { type KitRewardContent } from '@/components/game/KitReward'
import { Button } from '@/components/ui/button'
import { cn } from '@/lib/utils'
import type { AnswerRecord } from '@/types/game'
import { OPTION_LETTERS, type Category, type Question } from '@/types/question'
import { LEARNING_TEXT } from '@/components/game/gameText'

type LearningPanelProps = {
  question: Question
  // The question's category: the look of its full explanation (Read more).
  category?: Category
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
  // Next leads to the final question (Trivia, the four pieces): a discreet gold detail on the
  // button says it is the important next step (2026-12-16).
  nextFinal?: boolean
  // Overrides "Correct!" / "Not quite.", e.g. "You ran out of time." (several devices).
  verdict?: string
  // Overrides "Your answer", e.g. "Ana's answer" (several devices).
  answerLabel?: string
  // The player's name in `verdict` (several devices): one line, the name gives way.
  verdictName?: string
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
  // Phones and tablets (mobile review, 2026-11-25): a place on the question card's
  // category row (QuestionView) where Listen goes, at the category's right, as on the
  // question — instead of the verdict's row. Absent: on the verdict's row.
  listenSlot?: HTMLElement | null
  onNext: () => void
}


type RecapItem = { index: number; result: AnswerResult }

// The question screen after "Confirm answer" (D-FLOW-01): what happened, the correct
// answer, what to remember and why, how it builds resilience (in practice, in the
// Quiz), and the Kit reward.
// From 1024px (a desktop window): Next and the wait close the Remember card.
const WIDE = '(min-width: 64rem)'
function subscribeWide(onChange: () => void) {
  const query = window.matchMedia(WIDE)
  query.addEventListener('change', onChange)
  return () => query.removeEventListener('change', onChange)
}
const useWide = () =>
  useSyncExternalStore(subscribeWide, () => window.matchMedia(WIDE).matches, () => false)

function LearningPanel({
  question,
  category,
  answer,
  reward,
  withKit = true,
  progress,
  isLastQuestion,
  nextLabel = LEARNING_TEXT.nextQuestion,
  nextFinal = false,
  verdict: verdictText,
  answerLabel = LEARNING_TEXT.yourAnswer,
  verdictName,
  waitingFor,
  autoContinue,
  readingDelayMs,
  readOnOpen = true,
  listenSlot,
  onNext,
}: LearningPanelProps) {
  const nextRef = useRef<HTMLButtonElement>(null)
  const wide = useWide()
  const sectionRef = useRef<HTMLElement>(null)
  const verdictRef = useRef<HTMLHeadingElement>(null)
  const recapRef = useRef<HTMLUListElement>(null)
  // The full explanation (why, and how it builds resilience) in a dialog over the game,
  // opened with "Read more" (2026-11-23): the result stays compact, with the key message,
  // and a long explanation never makes the game screen scroll. Listen still reads it all.
  const [explanationOpen, setExplanationOpen] = useState(false)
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

  // What comes next: Next (or See results), or the wait for the player who goes on — with
  // the automatic continue's note when there is one.
  const turnArea = (
    <div className="flex flex-col gap-2 sm:flex-row-reverse sm:flex-wrap sm:items-center sm:justify-start sm:gap-x-3">
      {waitingFor ? (
        // One line: a long name gives way ("…"), never the card's height (2026-11-25).
        // The game's one waiting message (WaitingPill, 2026-12-16).
        <WaitingPill text={waitingToContinueText(waitingFor)} name={waitingFor} className="self-start sm:self-auto" />
      ) : (
        <Button
          ref={nextRef}
          size="touch"
          className={cn(
            'w-full max-w-full shrink-0 max-sm:h-12 sm:w-auto lg:max-w-[17rem]',
            // To the final question: a gold ring and a small gold mark, never loud.
            nextFinal && !isLastQuestion && 'ring-3 ring-reward-border ring-offset-2 ring-offset-background',
          )}
          onClick={onNext}
        >
          {nextFinal && !isLastQuestion && <Sparkles aria-hidden="true" className="size-5 text-reward" />}
          {/* A long name gives way ("Next: Adriansss…'s turn" → "…"); read whole. */}
          <span title={isLastQuestion ? undefined : nextLabel} className="min-w-0 truncate">
            {isLastQuestion ? LEARNING_TEXT.seeResults : nextLabel}
          </span>
        </Button>
      )}
      {autoContinue && (
        <div className="min-w-0 max-w-full">
          <AutoContinueNote autoContinue={autoContinue} onStayed={() => nextRef.current?.focus()} />
        </div>
      )}
    </div>
  )

  // Only when there is more than Remember to read (hasMoreToRead): the long explanation, a
  // connection or a source.
  const readMore = hasMoreToRead(question) && (
    <>
      {/* Opens the full explanation (a dialog): a 44px target at the card's left, under
            the key message. A JUSTSAFE ochre (gold) pill with an arrow (2026-11-23), so it
            reads as "there is more to open", lighter than the game's main buttons. */}
        <button
          type="button"
          aria-haspopup="dialog"
          onClick={() => setExplanationOpen(true)}
          // Phones and tablets (mobile review, 2026-11-24): at the card's top right, on
          // Remember's row (still after the key message for screen readers and the keyboard),
          // so the card is only as tall as its message.
          className="group -my-1 inline-flex min-h-11 items-center gap-1.5 self-start max-lg:absolute max-lg:top-[clamp(0.25rem,0.8svh,0.625rem)] max-lg:right-[clamp(0.5rem,1.5svh,1rem)] max-lg:my-0 rounded-full border-2 border-ochre bg-ochre-surface px-3.5 font-bold text-ink shadow-[0_2px_0_var(--ochre)] transition-colors hover:border-reward-border hover:bg-[color-mix(in_oklab,var(--ochre)_25%,var(--card))] focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-ring"
        >
          <BookOpen aria-hidden="true" className="size-5 text-ochre-foreground" />
          {LEARNING_TEXT.readMore}
          <ChevronRight aria-hidden="true" className="size-5 text-ochre-foreground transition-transform group-hover:translate-x-0.5 motion-reduce:transition-none" />
        </button>
    </>
  )

  return (
    // One column where it is narrow; from 48rem of its own width (a container query: the
    // answer tray), two — the result (verdict, answers, Kit reward) on the left, what to
    // learn (Remember, why, resilience) on the right, then Next under both, at the right.
    // What to learn is usually the longer part: its column takes three fifths of the width
    // (2026-11-20), so its lines are fuller and it grows less in height — never wider than
    // a comfortable reading line (46rem) on a very wide screen.
    // Each column flows on its own (2026-11-19), so the result and its Kit reward stay
    // together. Next ends the right column (2026-11-23): right under what to learn, or level
    // with the end of the result when that is longer — never on a row of its own under both
    // (four rows: the left column's last block and what to learn both reach into the
    // flexible third row, so the panel is only as tall as its longer column).
    <section
      ref={sectionRef}
      aria-labelledby="verdict"
      className="flex scroll-mt-4 flex-col gap-(--space-flow) @3xl:grid @3xl:grid-cols-[minmax(0,2fr)_minmax(0,3fr)] @3xl:grid-rows-[auto_auto_1fr_auto] @3xl:items-start @3xl:gap-x-6"
    >
      <div data-dim="" className="@3xl:col-start-1 @3xl:row-start-1">
        <FeedbackCallout variant={answer.isCorrect ? 'correct' : 'learning'} compact>
          {/* The verdict and the progress, on one row when they fit; nothing else (2026-11-23:
              Listen moved to what to learn, so this card is as low as its words). */}
          <div className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-1">
            <h2
              id="verdict"
              ref={verdictRef}
              tabIndex={-1}
              className="min-w-0 max-w-full text-2xl font-black tracking-tight outline-none max-sm:text-xl sm:text-3xl"
            >
              {verdictName && verdict ? <NameText text={verdict} name={verdictName} /> : verdict}
            </h2>
            {progress && <p className="font-medium text-foreground">{progress}</p>}
            {/* Phones and tablets (mobile review, 2026-11-24/25): Listen — it reads the whole
                result and what to learn — at the category's right on the question card when
                there is one (listenSlot); otherwise at the verdict's right, inside the card's
                own height, so Remember's row is only its label. */}
            {listenSlot ? (
              createPortal(<ListenButton source="feedback" compact chunks={chunks} what="the result and what to learn" />, listenSlot)
            ) : (
              <div className="-my-1.5 ml-auto shrink-0 self-center lg:hidden">
                <ListenButton source="feedback" compact chunks={chunks} what="the result and what to learn" />
              </div>
            )}
          </div>
        </FeedbackCallout>
      </div>

      <ul
        data-dim=""
        ref={recapRef}
        // A little room above (pt-1.5) for the first answer's tag on its top edge.
        className={cn('flex flex-col gap-3 pt-1.5 max-sm:gap-2.5 @3xl:col-start-1 @3xl:row-start-2', !reward && '@3xl:row-span-3')}
      >
        {recap
          .filter((item) => item.index >= 0)
          .map(({ index, result }) => (
            <li key={index}>
              <AnswerOption letter={OPTION_LETTERS[index]} result={result} compact>
                {question.options[index].text}
              </AnswerOption>
            </li>
          ))}
      </ul>

      {/* The key message; its explanation and how this builds resilience open with
          "Read more" (a dialog). */}
      <div className="flex flex-col gap-(--space-flow) @3xl:col-start-2 @3xl:row-span-3 @3xl:row-start-1 @3xl:max-w-[46rem]">
        {/* Listen on Remember's row, at its right (2026-11-23): it reads the whole learning
            state (the result included), as before. Its negative margin lets it reach into
            the card's padding, so the row grows by little more than the label. */}
        <ContentCard
          plainLabel
          label={
            <>
              <h2 className="eyebrow text-muted-foreground max-lg:flex max-lg:min-h-9 max-lg:items-center">{LEARNING_TEXT.remember}</h2>
              <div className="-my-2 ml-auto max-lg:hidden">
                {/* Phones and tablets: on the verdict's row instead (see above). */}
                <span className="contents max-lg:hidden">
                  <ListenButton source="feedback" chunks={chunks} what="the result and what to learn" />
                </span>
              </div>
            </>
          }
        >
          {/* In two columns, one step smaller (2026-11-20): still the largest text of the
              learning state, and the explanation beside it stays whole in the window. */}
          {/* 2026-12-16: one step lighter, so Read more reads as the action. */}
          <p data-dim="" className="text-xl leading-snug font-semibold max-sm:text-lg sm:text-2xl @3xl:text-xl">
            {question.feedback.takeaway}
          </p>
          {/* From 1024px (2026-12-17): the card ends with its footer — Read more at the left,
              what comes next (Next, or the wait) at the right, over a thin divider — so the turn
              is part of the card, never a control floating apart. Below, as before. */}
          {wide ? (
            <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2 border-t border-border pt-3">
              {/* Centred on the row (the button's own alignment is for the card's column). */}
              <div className="flex">{readMore}</div>
              <div className="ml-auto max-w-[65%] min-w-0">{turnArea}</div>
            </div>
          ) : (
            readMore
          )}
        </ContentCard>
      </div>

      {/* The full explanation, over the game (which stays as it is underneath). */}
      <ExplanationDialog
        open={explanationOpen}
        onOpenChange={setExplanationOpen}
        question={question}
        category={category}
        connectionHeading={connectionHeading}
        ConnectionIcon={ConnectionIcon}
      />

      {/* The Kit reward for a correct answer (beside what to learn in two columns: it is
          the result's reward). */}
      {reward && (
        <div data-dim="" className="@3xl:col-start-1 @3xl:row-span-2 @3xl:row-start-3">
          <KitReward {...reward} />
        </div>
      )}

      {/* Next: the final action, at the bottom right once everything above has been read
          (2026-11-20), at the end of the right column (2026-11-23) — never in the middle
          of the explanation. When
          the game goes on by itself (switched off for the MVP), the note sits to its left.
          Staying removes the note: the focus goes to Next. */}
      {/* Phones and tablets: Next (or the wait) at the end, kept at hand (StickyAction).
          From 1024px it closes the Remember card instead (2026-12-17). */}
      {!wide && <StickyAction className="@3xl:col-start-2 @3xl:row-start-4">{turnArea}</StickyAction>}
    </section>
  )
}

export default LearningPanel
