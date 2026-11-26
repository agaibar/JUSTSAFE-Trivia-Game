import { cn } from '@/lib/utils'
import { questionPositionText } from '@/components/game/gameText'

type QuestionPathProps = {
  // 1-based position of the current question.
  current: number
  // Absent when the game has no fixed length (Trivia): only the number is shown.
  total?: number
  // The player's answers so far, in order (true: correct). Each answered step is filled
  // green (correct) or orange (not quite); the rest stay white. Absent: filled as done.
  results?: boolean[]
}

// Shows where the player is in the round: one V5.2 step per question, outlined in ink
// (current: longer, on a hard edge). Since 2026-11-26 an answered step is green when it
// was right and orange when not (pending: white). Decorative: the words beside it and the
// progress line say the same.
function QuestionPath({ current, total, results }: QuestionPathProps) {
  return (
    // Phones and tablets (2026-11-25): compact, at the left, the steps beside the words.
    <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2 max-lg:justify-start max-lg:gap-x-2.5 max-lg:gap-y-0.5">
      {total !== undefined && (
        <ol aria-hidden="true" className="flex flex-wrap items-center gap-1.5 max-lg:gap-1">
          {Array.from({ length: total }, (_, index) => {
            const position = index + 1
            const result = results ? results[index] : position < current ? true : undefined
            return (
              <li
                key={position}
                className={cn(
                  'h-3 rounded-full border-2 max-lg:h-2.5',
                  position < current && 'w-6 border-ink max-lg:w-4',
                  position === current && 'h-4 w-10 border-ink shadow-[0_2px_0_var(--ink)] max-lg:h-3.5 max-lg:w-7',
                  position > current && 'w-6 border-input max-lg:w-4',
                  result === undefined
                    ? 'bg-card'
                    : results
                      ? result
                        ? 'bg-success-border'
                        : 'bg-learning-border'
                      : 'bg-primary',
                )}
              />
            )
          })}
        </ol>
      )}
      <p className="text-base font-bold max-lg:text-sm">
        {questionPositionText(current, total)}
      </p>
    </div>
  )
}

export default QuestionPath
