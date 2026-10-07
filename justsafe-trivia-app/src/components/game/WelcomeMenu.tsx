import { CircleHelp, Info, X } from 'lucide-react'
import { MenuDialog, MenuItem, MenuSeparator } from '@/components/layout/MenuDialog'

type WelcomeMenuProps = {
  open: boolean
  onOpenChange: (open: boolean) => void
  onOpenHowToPlay: () => void
  onOpenAbout: () => void
}

// The main menu outside a round. Future items (profile, language, privacy) join here
// only when they exist. Accessibility stays in the header.
function WelcomeMenu({ open, onOpenChange, onOpenHowToPlay, onOpenAbout }: WelcomeMenuProps) {
  return (
    <MenuDialog open={open} onOpenChange={onOpenChange} title="Menu">
      <MenuItem icon={CircleHelp} aria-haspopup="dialog" onClick={onOpenHowToPlay}>
        How to play
      </MenuItem>
      <MenuItem icon={Info} aria-haspopup="dialog" onClick={onOpenAbout}>
        About
      </MenuItem>
      <MenuSeparator />
      <MenuItem icon={X} onClick={() => onOpenChange(false)}>
        Close
      </MenuItem>
    </MenuDialog>
  )
}

export default WelcomeMenu
