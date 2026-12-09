import { useId, useState, type FormEvent } from 'react'
import { Trash2, X } from 'lucide-react'
import {
  CANCEL,
  DELETE_ACCOUNT_CONFIRM,
  DELETE_ACCOUNT_EXPLANATION,
  DELETE_ACCOUNT_TITLE,
  DELETE_PASSWORD_LABEL,
  formErrors,
  PASSWORD_REQUIRED,
} from '@/account/accountText'
import TextField from '@/components/account/TextField'
import { MenuDialog, MenuItem } from '@/components/layout/MenuDialog'

type DeleteAccountDialogProps = {
  open: boolean
  onOpenChange: (open: boolean) => void
  // Deletes the account with this password (the backend checks it); throws on a refusal.
  onDelete: (password: string) => Promise<void>
}

// Deleting the account, confirmed in a window of its own over the Profile (2026-12-09),
// instead of a panel opened inside it that moved and lengthened the page. The same
// confirmation as Sign out (MenuDialog, stacked): what is lost, the password, Cancel and
// the destructive action set apart by its colour. A tap outside does nothing; Cancel and
// Escape close it and change nothing. The focus opens on the password and returns to
// Delete account on Cancel.
function DeleteAccountDialog({ open, onOpenChange, onDelete }: DeleteAccountDialogProps) {
  const descriptionId = useId()
  const [password, setPassword] = useState('')
  const [error, setError] = useState<string>()
  const [busy, setBusy] = useState(false)

  // Closed by Cancel or Escape (never while deleting): nothing typed stays behind, so each
  // opening starts empty. A deletion that succeeds closes the Profile with it.
  const changeOpen = (next: boolean) => {
    if (busy) return
    if (!next) {
      setPassword('')
      setError(undefined)
    }
    onOpenChange(next)
  }

  const submit = async (event: FormEvent) => {
    event.preventDefault()
    if (!password) {
      setError(PASSWORD_REQUIRED)
      return
    }
    setBusy(true)
    setError(undefined)
    try {
      await onDelete(password)
    } catch (failure) {
      const messages = formErrors(failure, ['password'])
      setError(messages.fields.password ?? messages.form)
      setBusy(false)
    }
  }

  return (
    <MenuDialog
      open={open}
      onOpenChange={changeOpen}
      title={DELETE_ACCOUNT_TITLE}
      description={DELETE_ACCOUNT_EXPLANATION}
      descriptionId={descriptionId}
      stacked
    >
      <form noValidate onSubmit={submit} className="flex flex-col gap-3">
        <TextField
          label={DELETE_PASSWORD_LABEL}
          type="password"
          autoComplete="current-password"
          value={password}
          onChange={setPassword}
          error={error}
          maxLength={128}
          className="mb-2"
        />
        <MenuItem type="button" icon={X} variant="default" disabled={busy} onClick={() => changeOpen(false)}>
          {CANCEL}
        </MenuItem>
        <MenuItem type="submit" icon={Trash2} variant="destructive" aria-describedby={descriptionId} disabled={busy}>
          {DELETE_ACCOUNT_CONFIRM}
        </MenuItem>
      </form>
    </MenuDialog>
  )
}

export default DeleteAccountDialog
