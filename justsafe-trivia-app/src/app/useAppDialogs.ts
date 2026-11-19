import { useCallback, useEffect, useRef, useState } from 'react'
import { useAccessibility } from '@/accessibility/accessibilityContext'
import { speech } from '@/accessibility/speech'
import { localTimerPaused } from '@/hooks/useLocalQuestionTimer'
import { usePageVisible } from '@/hooks/usePageVisible'

export type InfoPanel = 'how-to-play' | 'about' | 'privacy'

// The app's own dialogs and what they do to the game around them:
// - one menu at a time: the Welcome menu outside a round, the pause menu inside it;
// - information panels (How to play, About, Privacy), opened from either menu and stacked over it;
// - the logo pressed during a game: confirm before leaving it;
// - the Accessibility panel (its state lives in the accessibility provider).
export function useAppDialogs({ accountScreenOpen }: { accountScreenOpen: boolean }) {
  const { isPanelOpen, setPanelOpen } = useAccessibility()
  const [isMenuOpen, setMenuOpen] = useState(false)
  const [infoPanel, setInfoPanel] = useState<InfoPanel | null>(null)
  const [isLeaveOpen, setLeaveOpen] = useState(false)

  // Opening the menu or Accessibility interrupts any reading. When the last dialog
  // closes, the current screen may read again from the beginning (see useAutoRead).
  const dialogOpen = isMenuOpen || isPanelOpen || infoPanel !== null || isLeaveOpen || accountScreenOpen
  const wasDialogOpen = useRef(false)
  useEffect(() => {
    if (dialogOpen) speech.interrupt()
    else if (wasDialogOpen.current) speech.resume()
    wasDialogOpen.current = dialogOpen
  }, [dialogOpen])

  // Pause model: the game's own dialogs over an active round pause it (the modal blocks
  // the game; account screens are not part of a round). The time per question (Single
  // Player, One device) also waits while the page is hidden — never for reading aloud;
  // the rules stay unaware.
  const pageVisible = usePageVisible()
  const timerPaused = localTimerPaused({
    gameDialogOpen: isMenuOpen || isPanelOpen || infoPanel !== null || isLeaveOpen,
    pageHidden: !pageVisible,
  })

  const closeMenu = useCallback(() => setMenuOpen(false), [])
  // Going home: every one of these closes (the account's screens are closed by the caller).
  const closeAll = () => {
    setLeaveOpen(false)
    setMenuOpen(false)
    setInfoPanel(null)
    setPanelOpen(false)
  }

  return {
    isMenuOpen,
    setMenuOpen,
    closeMenu,
    infoPanel,
    setInfoPanel,
    openHowToPlay: () => setInfoPanel('how-to-play'),
    openAbout: () => setInfoPanel('about'),
    openPrivacy: () => setInfoPanel('privacy'),
    closeInfoPanel: () => setInfoPanel(null),
    isLeaveOpen,
    setLeaveOpen,
    openAccessibility: () => setPanelOpen(true),
    closeAll,
    timerPaused,
  }
}
