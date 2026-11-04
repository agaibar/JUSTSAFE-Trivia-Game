import { useId } from 'react'
import { UserCheck, UserMinus } from 'lucide-react'
import { MenuDialog, MenuItem } from '@/components/layout/MenuDialog'
import { removeConfirmation } from '@/multiplayer/lobbyText'

type RemovePlayerDialogProps = {
  // The player to remove, as shown in the list (e.g. "María (A)"); null when closed.
  label: string | null
  onOpenChange: (open: boolean) => void
  onConfirm: () => void
}

// Asked before the host removes a player from the lobby (B9), as before leaving a room:
// keeping the player is the first and default choice (it has the focus); Escape also
// keeps them. Nothing happens until Remove is pressed.
function RemovePlayerDialog({ label, onOpenChange, onConfirm }: RemovePlayerDialogProps) {
  const descriptionId = useId()
  const text = removeConfirmation(label ?? '')
  return (
    <MenuDialog
      open={label !== null}
      onOpenChange={onOpenChange}
      title={text.title}
      description={text.description}
      descriptionId={descriptionId}
    >
      <MenuItem icon={UserCheck} variant="default" onClick={() => onOpenChange(false)}>
        {text.stay}
      </MenuItem>
      <MenuItem icon={UserMinus} aria-describedby={descriptionId} onClick={onConfirm}>
        {text.confirm}
      </MenuItem>
    </MenuDialog>
  )
}

export default RemovePlayerDialog
