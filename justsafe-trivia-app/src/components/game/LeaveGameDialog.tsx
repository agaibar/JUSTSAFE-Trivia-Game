import { useId } from 'react'
import { House, Play } from 'lucide-react'
import { MenuDialog, MenuItem } from '@/components/layout/MenuDialog'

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
      title="Leave this game?"
      description="Your current game will be lost."
      descriptionId={descriptionId}
    >
      <MenuItem icon={Play} variant="default" onClick={() => onOpenChange(false)}>
        Continue playing
      </MenuItem>
      <MenuItem icon={House} aria-describedby={descriptionId} onClick={onExit}>
        Exit to home
      </MenuItem>
    </MenuDialog>
  )
}

export default LeaveGameDialog
