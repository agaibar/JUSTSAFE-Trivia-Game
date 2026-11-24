import { useId, useState, type ReactNode } from 'react'
import { Info } from 'lucide-react'
import { questionSpeech } from '@/accessibility/speechText'
import { useAutoRead } from '@/accessibility/useAutoRead'
import ListenButton from '@/components/accessibility/ListenButton'
import AnswerOption from '@/components/game/AnswerOption'
import { Button } from '@/components/ui/button'
import type { Question } from '@/types/question'
import { QUESTION_TEXT } from '@/components/game/gameText'

type AnswerChoicesProps = {
  question: Question
  questionNumber: number
  // Absent when the game has no fixed length (Trivia).
  totalQuestions?: number
  // Read before the question, e.g. whose turn it is.
  intro?: string
  // The choice it starts with (several devices: the active player's, after a reload).
  initialSelectedId?: string | null
  // Each choice (several devices: shown on the other devices, never an answer).
  onSelect?: (optionId: string) => void
  onConfirm: (optionId: string) => void
  // The time left (a timed game), beside Listen on the instruction's row (2026-11-23).
  timer?: ReactNode
}

// Letters follow display order, independent of the option ids in content.
const LETTERS = ['A', 'B', 'C', 'D']

// Says that choosing is not answering: only Confirm answers.
const INSTRUCTION = QUESTION_TEXT.instruction

// Select → (change freely) → Confirm answer (D-FLOW-02). The selection is interface
// state only: the game engine sees the answer when it is confirmed.
function AnswerChoices({
  question,
  questionNumber,
  totalQuestions,
  intro,
  initialSelectedId = null,
  onSelect,
  onConfirm,
  timer,
}: AnswerChoicesProps) {
  const name = useId()
  const instructionId = `${name}-instruction`
  const chunks = [
    ...(intro ? [intro] : []),
    ...questionSpeech(question, questionNumber, totalQuestions, INSTRUCTION),
  ]
  const [selectedId, setSelectedId] = useState<string | null>(initialSelectedId)
  // Counts confirm attempts without a selection, so the hint is announced each time.
  const [missingAttempts, setMissingAttempts] = useState(0)
  // Mounted only while the answer is open: confirming stops the question's reading
  // (automatic or Listen) and the learning state starts its own.
  useAutoRead('question', chunks)

  const confirm = () => {
    if (selectedId) onConfirm(selectedId)
    else setMissingAttempts((n) => n + 1)
  }

  return (
    <div className="flex flex-col gap-(--space-choices)">
      {/* Listen sits right before the options it reads, the time left (if any) beside it.
          The minimum width scales with the text size: with larger text they move below
          rather than squeezing the instruction into a narrow column. */}
      <div className="flex flex-wrap items-center gap-3">
        <p id={instructionId} className="min-w-[9em] flex-1 font-medium text-muted-foreground">
          {INSTRUCTION}
        </p>
        <div className="flex items-center gap-3">
          {timer}
          <ListenButton source="question" chunks={chunks} what="the question" />
        </div>
      </div>

      <fieldset aria-labelledby={instructionId} className="flex flex-col gap-3">
        {/* Two columns only fit at the standard text size. A short window: the columns a
            little closer; the rows keep 12px, room for the "Selected" tag on a tile's top
            edge (AnswerOption, 2026-11-23) — 16px with larger text, as the tag grows with it.
            Each row as tall as its own taller answer (2026-11-23): two answers side by side
            stay level, but one long answer no longer makes every row as tall as it is. */}
        <div className="grid gap-3 large-text:gap-y-4 md:standard-text:grid-cols-2 h-short:lg:gap-x-2">
          {question.options.map((option, index) => (
            <AnswerOption
              key={option.id}
              letter={LETTERS[index]}
              choice={{
                name,
                checked: selectedId === option.id,
                onChange: () => {
                  setSelectedId(option.id)
                  setMissingAttempts(0)
                  onSelect?.(option.id)
                },
              }}
            >
              {option.text}
            </AnswerOption>
          ))}
        </div>
      </fieldset>

      {/* Never silently disabled: pressing it without a choice explains why, without
          growing the screen (2026-11-23): beside the button on its row; on a phone, where
          the button takes the row, as a tag on its top edge (as "Selected" on an answer).
          The alert takes no room until it says something. */}
      <div className="relative flex items-center gap-3">
        <Button size="touch" className="w-full shrink-0 sm:w-auto" onClick={confirm}>
          {QUESTION_TEXT.confirm}
        </Button>
        <div role="alert" className="min-w-0 sm:flex-1">
          {missingAttempts > 0 && (
            <p
              key={missingAttempts}
              className="absolute top-0 left-4 flex -translate-y-[40%] items-center gap-1.5 rounded-full border-2 border-learning-border bg-card px-2.5 leading-tight font-semibold whitespace-nowrap text-learning sm:static sm:translate-y-0 sm:gap-2 sm:rounded-none sm:border-0 sm:bg-transparent sm:px-0 sm:whitespace-normal"
            >
              <Info aria-hidden="true" className="size-5 shrink-0" />
              {QUESTION_TEXT.chooseFirst}
            </p>
          )}
        </div>
      </div>
    </div>
  )
}

export default AnswerChoices
