import { useEffect, useRef, useState } from 'react'
import { CircleHelp, LogOut, Play } from 'lucide-react'
import AccessibilitySymbol from '@/components/accessibility/AccessibilitySymbol'
import { MenuDialog, MenuItem, MenuSeparator } from '@/components/layout/MenuDialog'
import { COMMON_TEXT, MENU_TEXT } from '@/app/appText'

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
        title={MENU_TEXT.leaveRoundTitle}
        description={MENU_TEXT.leaveRoundDescription}
        descriptionId="game-menu-description"
      >
        <MenuItem
          ref={cancelRef}
          variant="default"
          aria-describedby="game-menu-description"
          onClick={() => goTo('menu')}
        >
          {COMMON_TEXT.cancel}
        </MenuItem>
        <MenuItem icon={LogOut} onClick={onExit}>
          {MENU_TEXT.leaveRound}
        </MenuItem>
      </MenuDialog>
    )
  }

  return (
    <MenuDialog
      open={open}
      onOpenChange={handleOpenChange}
      title={MENU_TEXT.gamePaused}
      description={MENU_TEXT.gamePausedDescription}
    >
      {/* First in order, so it receives focus when the menu opens. */}
      <MenuItem icon={Play} variant="default" onClick={() => handleOpenChange(false)}>
        {COMMON_TEXT.continue}
      </MenuItem>
      <MenuItem icon={AccessibilitySymbol} aria-haspopup="dialog" onClick={onOpenAccessibility}>
        {COMMON_TEXT.accessibility}
      </MenuItem>
      <MenuItem icon={CircleHelp} aria-haspopup="dialog" onClick={onOpenHowToPlay}>
        {COMMON_TEXT.howToPlay}
      </MenuItem>
      <MenuSeparator />
      <MenuItem ref={exitRef} icon={LogOut} onClick={() => goTo('confirm-exit')}>
        {MENU_TEXT.leaveRound}
      </MenuItem>
    </MenuDialog>
  )
}

export default GameMenu
