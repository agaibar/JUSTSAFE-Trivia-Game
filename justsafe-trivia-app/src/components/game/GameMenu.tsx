import { useEffect, useRef, useState } from 'react'
import { Accessibility, LogOut, Play } from 'lucide-react'
import { Dialog } from 'radix-ui'
import { useDialogReturnFocus } from '@/components/layout/useDialogReturnFocus'
import { Button } from '@/components/ui/button'

type GameMenuProps = {
  open: boolean
  onOpenChange: (open: boolean) => void
  onOpenAccessibility: () => void
  onExit: () => void
}

// Large, left-aligned, wrapping buttons so labels stay readable at Extra large text.
const ITEM = 'h-auto min-h-14 w-full justify-start gap-3 py-3 text-left whitespace-normal'

// The in-round menu. Opening it IS the pause: the modal blocks the game underneath,
// and the open state lives in App so a future timer (or the speech layer) can react.
// Plain buttons in a dialog, not role="menu". Exit is confirmed in the same dialog.
function GameMenu({ open, onOpenChange, onOpenAccessibility, onExit }: GameMenuProps) {
  const [step, setStep] = useState<'menu' | 'confirm-exit'>('menu')
  const returnFocus = useDialogReturnFocus()
  const exitRef = useRef<HTMLButtonElement>(null)
  const cancelRef = useRef<HTMLButtonElement>(null)
  const stepChanged = useRef(false)

  // Each step change moves focus to the safe choice of the new step.
  useEffect(() => {
    if (!stepChanged.current) return
    stepChanged.current = false
    ;(step === 'confirm-exit' ? cancelRef : exitRef).current?.focus()
  }, [step])

  const goTo = (next: typeof step) => {
    stepChanged.current = true
    setStep(next)
  }

  const handleOpenChange = (next: boolean) => {
    // Escape on the confirmation goes one step back, not straight to the game.
    if (!next && step === 'confirm-exit') {
      goTo('menu')
      return
    }
    if (!next) setStep('menu')
    onOpenChange(next)
  }

  const confirming = step === 'confirm-exit'

  return (
    <Dialog.Root open={open} onOpenChange={handleOpenChange}>
      <Dialog.Portal>
        <Dialog.Overlay className="fixed inset-0 z-40 bg-foreground/60" />
        <Dialog.Content
          {...returnFocus}
          // A stray tap outside must not resume the game: only Continue or Escape do.
          onPointerDownOutside={(event) => event.preventDefault()}
          className="fixed top-1/2 left-1/2 z-50 flex max-h-[calc(100svh-2rem)] w-[calc(100%-2rem)] max-w-sm -translate-x-1/2 -translate-y-1/2 flex-col gap-5 overflow-y-auto rounded-2xl border border-border bg-card p-5 text-card-foreground shadow-xl outline-none sm:p-6"
        >
          <div className="flex flex-col gap-1">
            <Dialog.Title className="text-2xl font-bold">
              {confirming ? 'Leave this round?' : 'Game paused'}
            </Dialog.Title>
            <Dialog.Description id="game-menu-description" className="text-muted-foreground">
              {confirming
                ? 'You will return to the Welcome screen. Your answers and the Resilience Kit elements unlocked in this round are not saved.'
                : 'Your progress in this round is kept while the game is paused.'}
            </Dialog.Description>
          </div>

          {confirming ? (
            <div className="flex flex-col gap-3">
              <Button
                ref={cancelRef}
                size="touch"
                aria-describedby="game-menu-description"
                className={ITEM}
                onClick={() => goTo('menu')}
              >
                Cancel
              </Button>
              <Button variant="outline" size="touch" className={ITEM} onClick={onExit}>
                <LogOut aria-hidden="true" />
                Leave round
              </Button>
            </div>
          ) : (
            <div className="flex flex-col gap-3">
              {/* First in order, so it receives focus when the menu opens. */}
              <Button size="touch" className={ITEM} onClick={() => handleOpenChange(false)}>
                <Play aria-hidden="true" />
                Continue
              </Button>
              <Button
                variant="outline"
                size="touch"
                aria-haspopup="dialog"
                className={ITEM}
                onClick={onOpenAccessibility}
              >
                <Accessibility aria-hidden="true" />
                Accessibility
              </Button>
              {/* How to play joins here in Phase 5d, once its content exists. */}
              <div className="mt-2 border-t border-border pt-5">
                <Button
                  ref={exitRef}
                  variant="outline"
                  size="touch"
                  className={ITEM}
                  onClick={() => goTo('confirm-exit')}
                >
                  <LogOut aria-hidden="true" />
                  Exit to Welcome
                </Button>
              </div>
            </div>
          )}
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  )
}

export default GameMenu
