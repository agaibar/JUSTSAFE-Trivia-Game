import { useId, type Ref } from 'react'
import { CircleAlert, FileText } from 'lucide-react'
import { PRIVACY_ACK_LABEL, PRIVACY_ACK_REQUIRED, PRIVACY_NOTICE_LINK } from '@/account/accountText'

type PrivacyAcknowledgementProps = {
  checked: boolean
  onChange: (checked: boolean) => void
  // Shows the Privacy Notice inside the app (the form stays as it is, behind it).
  onReadNotice: () => void
  // "Read the Privacy Notice", to return the focus to it after reading.
  noticeButtonRef?: Ref<HTMLButtonElement>
  error?: string
}

// Creating an account: the person confirms having read the Privacy Notice — a required box,
// never ticked in advance, and only ticked here: reading the notice never ticks it. Its
// label is a real <label> for the box; "Read the Privacy Notice" stays outside it (inside a
// label it would also tick the box) and opens the notice within the app, never in another
// tab. "Required" and the error are read with the box (aria-describedby); an error marks it
// (aria-invalid) with an icon and words.
//
// An acknowledgement, not a consent: optional consents (e.g. news by email) would be
// separate boxes, never mixed with this one.
function PrivacyAcknowledgement({ checked, onChange, onReadNotice, noticeButtonRef, error }: PrivacyAcknowledgementProps) {
  const id = useId()
  const hintId = `${id}-hint`
  const errorId = `${id}-error`
  return (
    <div className="flex flex-col gap-1">
      <div className="flex items-start gap-3">
        <input
          id={id}
          type="checkbox"
          checked={checked}
          onChange={(e) => onChange(e.target.checked)}
          required
          aria-invalid={error ? true : undefined}
          aria-describedby={[hintId, error && errorId].filter(Boolean).join(' ')}
          className="mt-1 size-5 shrink-0 cursor-pointer accent-primary focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-ring"
        />
        <label htmlFor={id} className="cursor-pointer text-base font-semibold">
          {PRIVACY_ACK_LABEL}
        </label>
      </div>
      <p className="flex flex-wrap items-center gap-x-3 pl-8 text-base text-muted-foreground">
        <span id={hintId}>{PRIVACY_ACK_REQUIRED}</span>
        <button
          ref={noticeButtonRef}
          type="button"
          onClick={onReadNotice}
          className="inline-flex min-h-11 items-center gap-1 rounded-md font-semibold text-foreground underline underline-offset-4 hover:no-underline focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-ring"
        >
          <FileText aria-hidden="true" className="size-4" />
          {PRIVACY_NOTICE_LINK}
        </button>
      </p>
      {error && (
        <p id={errorId} className="flex items-start gap-1.5 pl-8 text-base font-semibold text-destructive">
          <CircleAlert aria-hidden="true" className="mt-1 size-4 shrink-0" />
          {error}
        </p>
      )}
    </div>
  )
}

export default PrivacyAcknowledgement
