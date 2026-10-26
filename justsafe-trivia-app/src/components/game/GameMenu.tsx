import { useEffect, useRef, useState } from 'react'
import { CircleHelp, LogOut, Play } from 'lucide-react'
import AccessibilitySymbol from '@/components/accessibility/AccessibilitySymbol'
import { MenuDialog, MenuItem, MenuSeparator } from '@/components/layout/MenuDialog'

type GameMenuProps = {
  open: boolean
  onOpenChange: (open: boolean) => void
  onOpenAccessibility: () => void
  onOpenHowToPlay: () => void
  onExit: () => void
}

// The in-round menu. Opening it IS the pause: the modal blocks the game underneath,
// and the open state lives in App so a future timer (or the speech layer) can react.
// Exit is confirmed in the same dialog.
function GameMenu({ open, onOpenChange, onOpenAccessibility, onOpenHowToPlay, onExit }: GameMenuProps) {
  const [step, setStep] = useState<'menu' | 'confirm-exit'>('menu')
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

  if (step === 'confirm-exit') {
    return (
      <MenuDialog
        open={open}
        onOpenChange={handleOpenChange}
        title="Leave this round?"
        description="You will return to the start screen. Your answers and the Resilience Kit elements unlocked in this round are not saved."
        descriptionId="game-menu-description"
      >
        <MenuItem
          ref={cancelRef}
          variant="default"
          aria-describedby="game-menu-description"
          onClick={() => goTo('menu')}
        >
          Cancel
        </MenuItem>
        <MenuItem icon={LogOut} onClick={onExit}>
          Leave round
        </MenuItem>
      </MenuDialog>
    )
  }

  return (
    <MenuDialog
      open={open}
      onOpenChange={handleOpenChange}
      title="Game paused"
      description="Your progress in this round is kept while the game is paused."
    >
      {/* First in order, so it receives focus when the menu opens. */}
      <MenuItem icon={Play} variant="default" onClick={() => handleOpenChange(false)}>
        Continue
      </MenuItem>
      <MenuItem icon={AccessibilitySymbol} aria-haspopup="dialog" onClick={onOpenAccessibility}>
        Accessibility
      </MenuItem>
      <MenuItem icon={CircleHelp} aria-haspopup="dialog" onClick={onOpenHowToPlay}>
        How to play
      </MenuItem>
      <MenuSeparator />
      <MenuItem ref={exitRef} icon={LogOut} onClick={() => goTo('confirm-exit')}>
        Leave round
      </MenuItem>
    </MenuDialog>
  )
}

export default GameMenu
