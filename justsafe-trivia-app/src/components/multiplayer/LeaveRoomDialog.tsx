import { useId } from 'react'
import { DoorOpen, LogOut } from 'lucide-react'
import { MenuDialog, MenuItem } from '@/components/layout/MenuDialog'
import { LEAVE_CONFIRMATIONS, type LeaveKind } from '@/multiplayer/lobbyText'

type LeaveRoomDialogProps = {
  // A player leaving the lobby, the host closing the room, or a player leaving the game.
  kind: LeaveKind
  open: boolean
  onOpenChange: (open: boolean) => void
  onConfirm: () => void
}

// Asked before leaving or closing a room: the same dialog as "Leave this game?". Staying
// is the first and default choice (it has the focus); Escape also stays. Nothing happens
// until the leaving choice is pressed.
function LeaveRoomDialog({ kind, open, onOpenChange, onConfirm }: LeaveRoomDialogProps) {
  const descriptionId = useId()
  const text = LEAVE_CONFIRMATIONS[kind]
  return (
    <MenuDialog
      open={open}
      onOpenChange={onOpenChange}
      title={text.title}
      description={text.description}
      descriptionId={descriptionId}
    >
      <MenuItem icon={DoorOpen} variant="default" onClick={() => onOpenChange(false)}>
        {text.stay}
      </MenuItem>
      <MenuItem icon={LogOut} aria-describedby={descriptionId} onClick={onConfirm}>
        {text.confirm}
      </MenuItem>
    </MenuDialog>
  )
}

export default LeaveRoomDialog
