import { useId, useState } from 'react'
import { Info } from 'lucide-react'
import { useAutoRead } from '@/accessibility/useAutoRead'
import AnswerOption from '@/components/game/AnswerOption'
import { Button } from '@/components/ui/button'
import type { Question } from '@/types/question'

type AnswerChoicesProps = {
  question: Question
  // The question's read-aloud text, read automatically while the player chooses.
  chunks: string[]
  onConfirm: (optionId: string) => void
}

// Letters follow display order, independent of the option ids in content.
const LETTERS = ['A', 'B', 'C', 'D']

// Select → (change freely) → Confirm answer (D-FLOW-02). The selection is interface
// state only: the game engine sees the answer when it is confirmed.
function AnswerChoices({ question, chunks, onConfirm }: AnswerChoicesProps) {
  const name = useId()
  const [selectedId, setSelectedId] = useState<string | null>(null)
  // Counts confirm attempts without a selection, so the hint is announced each time.
  const [missingAttempts, setMissingAttempts] = useState(0)
  // Mounted only while the answer is open: confirming stops the question's reading
  // and the learning state starts its own.
  useAutoRead('question', chunks)

  const confirm = () => {
    if (selectedId) onConfirm(selectedId)
    else setMissingAttempts((n) => n + 1)
  }

  return (
    <div className="flex flex-col gap-5">
      <fieldset className="flex flex-col gap-3">
        <legend className="mb-3 font-medium text-muted-foreground">Choose one answer</legend>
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
          Confirm answer
        </Button>
        <div role="alert">
          {missingAttempts > 0 && (
            <p key={missingAttempts} className="flex items-center gap-2 font-semibold text-learning">
              <Info aria-hidden="true" className="size-5 shrink-0" />
              Choose an answer first
            </p>
          )}
        </div>
      </div>
    </div>
  )
}

export default AnswerChoices
