import { useId } from 'react'
import { LogOut, X } from 'lucide-react'
import { SIGN_OUT, SIGN_OUT_EXPLANATION, SIGN_OUT_TITLE, CANCEL } from '@/account/accountText'
import { MenuDialog, MenuItem } from '@/components/layout/MenuDialog'

type SignOutDialogProps = {
  open: boolean
  onOpenChange: (open: boolean) => void
  onSignOut: () => void
}

// A small safety step before signing out, saying that nothing is deleted: the account,
// its profile and saved games stay for the next sign-in. Cancel is the first and default
// choice (it has the focus); Escape also cancels. Same dialog as "Leave this game?".
function SignOutDialog({ open, onOpenChange, onSignOut }: SignOutDialogProps) {
  const descriptionId = useId()
  return (
    <MenuDialog
      open={open}
      onOpenChange={onOpenChange}
      title={SIGN_OUT_TITLE}
      description={SIGN_OUT_EXPLANATION}
      descriptionId={descriptionId}
      // Over the Profile: its own veil above it, the ink-lined panel (2026-12-09).
      stacked
    >
      <MenuItem icon={X} variant="default" onClick={() => onOpenChange(false)}>
        {CANCEL}
      </MenuItem>
      <MenuItem icon={LogOut} aria-describedby={descriptionId} onClick={onSignOut}>
        {SIGN_OUT}
      </MenuItem>
    </MenuDialog>
  )
}

export default SignOutDialog
