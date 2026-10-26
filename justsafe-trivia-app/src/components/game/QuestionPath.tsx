import { cn } from '@/lib/utils'

type QuestionPathProps = {
  // 1-based position of the current question.
  current: number
  // Absent when the game has no fixed length (Trivia): only the number is shown.
  total?: number
}

// Shows where the player is in the round. It deliberately never shows
// right or wrong answers: it is a position aid, not a score.
function QuestionPath({ current, total }: QuestionPathProps) {
  return (
    <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2">
      {total !== undefined && (
        <ol aria-hidden="true" className="flex flex-wrap items-center gap-2">
          {Array.from({ length: total }, (_, index) => {
            const position = index + 1
            return (
              <li
                key={position}
                className={cn(
                  'rounded-full',
                  position < current && 'size-3 bg-primary',
                  position === current && 'size-5 border-4 border-primary bg-card',
                  position > current && 'size-3 border-2 border-input bg-card',
                )}
              />
            )
          })}
        </ol>
      )}
      <p className="text-base font-medium text-muted-foreground">
        {total === undefined ? `Question ${current}` : `Question ${current} of ${total}`}
      </p>
    </div>
  )
}

export default QuestionPath
