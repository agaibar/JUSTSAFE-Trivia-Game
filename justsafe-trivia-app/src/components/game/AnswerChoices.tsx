import { useId, useState } from 'react'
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
    <div className="flex flex-col gap-[clamp(0.75rem,1.8svh,1.25rem)]">
      {/* Listen sits right before the options it reads. The minimum width scales with
          the text size: with larger text Listen moves below rather than squeezing the
          instruction into a narrow column. */}
      <div className="flex flex-wrap items-center gap-3">
        <p id={instructionId} className="min-w-[9em] flex-1 font-medium text-muted-foreground">
          {INSTRUCTION}
        </p>
        <ListenButton source="question" chunks={chunks} what="the question" />
      </div>

      <fieldset aria-labelledby={instructionId} className="flex flex-col gap-3">
        {/* Two columns only fit at the standard text size. */}
        <div className="grid gap-3 md:standard-text:auto-rows-fr md:standard-text:grid-cols-2">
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

      <div className="flex flex-col gap-3">
        {/* Never silently disabled: pressing it without a choice explains why. */}
        <Button size="touch" className="w-full sm:w-auto sm:self-start" onClick={confirm}>
          {QUESTION_TEXT.confirm}
        </Button>
        <div role="alert">
          {missingAttempts > 0 && (
            <p key={missingAttempts} className="flex items-center gap-2 font-semibold text-learning">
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
