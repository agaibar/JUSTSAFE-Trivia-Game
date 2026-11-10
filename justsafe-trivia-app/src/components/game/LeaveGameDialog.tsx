import { useId } from 'react'
import { House, Play } from 'lucide-react'
import { MenuDialog, MenuItem } from '@/components/layout/MenuDialog'
import { MENU_TEXT } from '@/app/appText'

type LeaveGameDialogProps = {
  open: boolean
  onOpenChange: (open: boolean) => void
  onExit: () => void
}

// Asked when the logo is pressed during a game: going home would end it. Continuing is
// the first and default choice (it has the focus); Escape also continues. Nothing is
// lost until "Exit to home" is pressed.
function LeaveGameDialog({ open, onOpenChange, onExit }: LeaveGameDialogProps) {
  const descriptionId = useId()
  return (
    <MenuDialog
      open={open}
      onOpenChange={onOpenChange}
      title={MENU_TEXT.leaveGameTitle}
      description={MENU_TEXT.leaveGameDescription}
      descriptionId={descriptionId}
    >
      <MenuItem icon={Play} variant="default" onClick={() => onOpenChange(false)}>
        {MENU_TEXT.continuePlaying}
      </MenuItem>
      <MenuItem icon={House} aria-describedby={descriptionId} onClick={onExit}>
        {MENU_TEXT.exitToHome}
      </MenuItem>
    </MenuDialog>
  )
}

export default LeaveGameDialog
