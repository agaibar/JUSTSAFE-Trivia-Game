import { CircleHelp, Info, X } from 'lucide-react'
import { MenuDialog, MenuItem, MenuSeparator } from '@/components/layout/MenuDialog'
import { COMMON_TEXT } from '@/app/appText'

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
    <MenuDialog open={open} onOpenChange={onOpenChange} title={COMMON_TEXT.menu}>
      <MenuItem icon={CircleHelp} aria-haspopup="dialog" onClick={onOpenHowToPlay}>
        {COMMON_TEXT.howToPlay}
      </MenuItem>
      <MenuItem icon={Info} aria-haspopup="dialog" onClick={onOpenAbout}>
        {COMMON_TEXT.about}
      </MenuItem>
      <MenuSeparator />
      <MenuItem icon={X} onClick={() => onOpenChange(false)}>
        {COMMON_TEXT.close}
      </MenuItem>
    </MenuDialog>
  )
}

export default WelcomeMenu
