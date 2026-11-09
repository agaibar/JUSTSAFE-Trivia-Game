import { useId } from 'react'
import { UserRound, X } from 'lucide-react'
import { CANCEL, CONTINUE_AS_GUEST, GUEST_CONFIRM_EXPLANATION, GUEST_CONFIRM_TITLE } from '@/account/accountText'
import { MenuDialog, MenuItem } from '@/components/layout/MenuDialog'

type GuestConfirmDialogProps = {
  open: boolean
  onOpenChange: (open: boolean) => void
  onContinue: () => void
}

// The Welcome screen's "Continue as a guest", confirmed: it decides where the games are
// kept (this device), and says an account can still come later. Continue is the first
// choice (it has the focus); Cancel or Escape stays on the Welcome screen. Same dialog as
// "Sign out?".
function GuestConfirmDialog({ open, onOpenChange, onContinue }: GuestConfirmDialogProps) {
  const descriptionId = useId()
  return (
    <MenuDialog
      open={open}
      onOpenChange={onOpenChange}
      title={GUEST_CONFIRM_TITLE}
      description={GUEST_CONFIRM_EXPLANATION}
      descriptionId={descriptionId}
    >
      <MenuItem icon={UserRound} variant="default" aria-describedby={descriptionId} onClick={onContinue}>
        {CONTINUE_AS_GUEST}
      </MenuItem>
      <MenuItem icon={X} onClick={() => onOpenChange(false)}>
        {CANCEL}
      </MenuItem>
    </MenuDialog>
  )
}

export default GuestConfirmDialog
