import { cn } from '@/lib/utils'
import { questionPositionText } from '@/components/game/gameText'

type QuestionPathProps = {
  // 1-based position of the current question.
  current: number
  // Absent when the game has no fixed length (Trivia): only the number is shown.
  total?: number
}

// Shows where the player is in the round: one V5.2 step per question, outlined in ink
// (done: filled; current: longer, on a hard edge). It deliberately never shows right or
// wrong answers: it is a position aid, not a score.
function QuestionPath({ current, total }: QuestionPathProps) {
  return (
    <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2">
      {total !== undefined && (
        <ol aria-hidden="true" className="flex flex-wrap items-center gap-1.5">
          {Array.from({ length: total }, (_, index) => {
            const position = index + 1
            return (
              <li
                key={position}
                className={cn(
                  'h-3 rounded-full border-2',
                  position < current && 'w-6 border-ink bg-primary',
                  position === current && 'h-4 w-10 border-ink bg-card shadow-[0_2px_0_var(--ink)]',
                  position > current && 'w-6 border-input bg-card',
                )}
              />
            )
          })}
        </ol>
      )}
      <p className="text-base font-bold">
        {questionPositionText(current, total)}
      </p>
    </div>
  )
}

export default QuestionPath
