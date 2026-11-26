import { COMMON_TEXT } from '@/app/appText'
import { QUIZ_RESULT_TEXT } from '@/components/quiz/quizText'
import { Button } from '@/components/ui/button'
import { cn } from '@/lib/utils'

type ResultActionsProps = {
  // Absent where the game cannot be played again from here (a room).
  onPlayAgain?: () => void
  // Back to the set-up with this game's settings; absent in a room.
  onChangeSettings?: () => void
  onExit: () => void
  className?: string
}

// The ways on from a result, the same in every mode (2026-11-26): Play again, Change
// settings, Back to start. Phones: all on one row, as wide as each other — a label that
// needs it takes two short lines inside its 48px button, never a row of its own.
function ResultActions({ onPlayAgain, onChangeSettings, onExit, className }: ResultActionsProps) {
  const phone = 'max-sm:h-auto max-sm:min-h-12 max-sm:px-2 max-sm:text-base max-sm:leading-tight max-sm:whitespace-normal'
  return (
    <div
      className={cn(
        'flex flex-col gap-3 max-sm:grid max-sm:auto-cols-[minmax(0,1fr)] max-sm:grid-flow-col max-sm:gap-2 sm:flex-row sm:flex-wrap',
        className,
      )}
    >
      {onPlayAgain && (
        <Button size="touch" className={phone} onClick={onPlayAgain}>
          {COMMON_TEXT.playAgain}
        </Button>
      )}
      {onChangeSettings && (
        <Button variant="outline" size="touch" className={phone} onClick={onChangeSettings}>
          {QUIZ_RESULT_TEXT.changeSettings}
        </Button>
      )}
      <Button variant={onPlayAgain ? 'outline' : 'default'} size="touch" className={phone} onClick={onExit}>
        {COMMON_TEXT.backToStart}
      </Button>
    </div>
  )
}

export default ResultActions
