import { useEffect, useRef, useState, type FormEvent } from 'react'
import { useAccount } from '@/account/accountContext'
import type { AccountLink } from '@/account/accountState'
import {
  ACCOUNTS_UNAVAILABLE,
  ASK_NEW_RESET_LINK,
  CONFIRM_NEW_PASSWORD_LABEL,
  CONTINUE,
  EMAIL_VERIFIED,
  EMAIL_VERIFIED_DETAIL,
  formErrors,
  INVALID_LINK,
  NEW_PASSWORD_LABEL,
  newPasswordErrors,
  PASSWORD_CHANGED,
  PASSWORD_HINT,
  RESEND_VERIFICATION,
  RESET_PASSWORD_TITLE,
  SAVE_NEW_PASSWORD,
  SHOW_PASSWORD,
  SIGN_IN_BUTTON,
  SIGN_IN_TO_RESEND,
  VERIFICATION_SENT,
  VERIFY_EMAIL_TITLE,
  VERIFYING_EMAIL,
} from '@/account/accountText'
import FormMessage from '@/components/account/FormMessage'
import TextField from '@/components/account/TextField'
import ScreenDialog from '@/components/layout/ScreenDialog'
import { Button } from '@/components/ui/button'
import { ApiError } from '@/services/apiClient'

// The screens a link from an account email opens (the app starts on them): verifying the
// email, or choosing a new password. Closing returns to wherever the app is — the game
// is never touched.
function EmailLinkPanel() {
  const { screen, openScreen, link } = useAccount()
  const open = (screen === 'verify-email' || screen === 'reset-password') && link !== null && link.kind === screen
  return (
    <ScreenDialog
      open={open}
      onOpenChange={(next) => !next && openScreen(null)}
      title={screen === 'reset-password' ? RESET_PASSWORD_TITLE : VERIFY_EMAIL_TITLE}
    >
      {open && link.kind === 'verify-email' && <VerifyEmail key={link.token} link={link} />}
      {open && link.kind === 'reset-password' && <ResetPassword key={link.token} link={link} />}
    </ScreenDialog>
  )
}

type Outcome = 'working' | 'done' | 'invalid' | 'unavailable'

// The link is used as soon as the screen opens; the result is said in words.
function VerifyEmail({ link }: { link: AccountLink }) {
  const { state, check, verifyEmail, resendVerification, openScreen } = useAccount()
  const [outcome, setOutcome] = useState<Outcome>('working')
  const [resent, setResent] = useState<string | null>(null)
  const started = useRef(false)

  useEffect(() => {
    if (started.current) return // React's development double effect: the link works once.
    started.current = true
    // The session first: who is signed in, and the CSRF cookie the request needs (the link
    // may open in a browser that never used the app).
    check()
      .then(() => verifyEmail(link))
      .then(() => setOutcome('done'))
      .catch((error) => setOutcome(error instanceof ApiError && error.kind === 'rejected' ? 'invalid' : 'unavailable'))
  }, [link, check, verifyEmail])

  const resend = async () => {
    try {
      await resendVerification()
      setResent(VERIFICATION_SENT)
    } catch (error) {
      setResent(formErrors(error).form ?? ACCOUNTS_UNAVAILABLE)
    }
  }

  if (outcome === 'working') {
    return (
      <p role="status" className="text-muted-foreground">
        {VERIFYING_EMAIL}
      </p>
    )
  }
  if (outcome === 'done') {
    return (
      <div className="flex max-w-md flex-col items-start gap-4">
        <FormMessage tone="success">{EMAIL_VERIFIED}</FormMessage>
        <p>{EMAIL_VERIFIED_DETAIL}</p>
        <Button size="touch" className="sm:min-w-48" onClick={() => openScreen(null)}>
          {CONTINUE}
        </Button>
      </div>
    )
  }
  return (
    <div className="flex max-w-md flex-col items-start gap-4">
      <FormMessage tone="error">{outcome === 'invalid' ? INVALID_LINK : ACCOUNTS_UNAVAILABLE}</FormMessage>
      {outcome === 'invalid' &&
        (state.status === 'authenticated' ? (
          <Button variant="outline" size="touch" onClick={() => void resend()}>
            {RESEND_VERIFICATION}
          </Button>
        ) : (
          <>
            <p>{SIGN_IN_TO_RESEND}</p>
            <Button size="touch" onClick={() => openScreen('sign-in')}>
              {SIGN_IN_BUTTON}
            </Button>
          </>
        ))}
      {resent && <p role="status">{resent}</p>}
    </div>
  )
}

function ResetPassword({ link }: { link: AccountLink }) {
  const { resetPassword, check, openScreen } = useAccount()
  const [values, setValues] = useState({ password: '', confirm: '' })
  const [showPassword, setShowPassword] = useState(false)
  const [errors, setErrors] = useState<Record<string, string>>({})
  const [outcome, setOutcome] = useState<'form' | 'done' | 'invalid'>('form')
  const [formError, setFormError] = useState<string>()
  const [busy, setBusy] = useState(false)
  const formRef = useRef<HTMLFormElement>(null)
  const resultRef = useRef<HTMLParagraphElement>(null)

  // The forms need the CSRF cookie: one session request when the screen opens.
  useEffect(() => {
    void check()
  }, [check])

  const focusResult = () => requestAnimationFrame(() => resultRef.current?.focus())

  const submit = async (event: FormEvent) => {
    event.preventDefault()
    setFormError(undefined)
    const found = newPasswordErrors(values)
    setErrors(found)
    if (Object.keys(found).length > 0) {
      requestAnimationFrame(() => formRef.current?.querySelector<HTMLElement>('[aria-invalid="true"]')?.focus())
      return
    }
    setBusy(true)
    try {
      await resetPassword(link, values.password)
      setOutcome('done')
      focusResult()
    } catch (error) {
      const messages = formErrors(error, ['new_password'])
      if (error instanceof ApiError && error.kind === 'rejected' && messages.form && !messages.fields.new_password) {
        setOutcome('invalid')
        focusResult()
      } else {
        setErrors(messages.fields)
        setFormError(messages.form)
      }
    } finally {
      setBusy(false)
    }
  }

  if (outcome === 'done') {
    return (
      <div className="flex max-w-md flex-col items-start gap-4">
        <FormMessage ref={resultRef} tone="success">
          {PASSWORD_CHANGED}
        </FormMessage>
        <Button size="touch" className="sm:min-w-48" onClick={() => openScreen('sign-in')}>
          {SIGN_IN_BUTTON}
        </Button>
      </div>
    )
  }
  if (outcome === 'invalid') {
    return (
      <div className="flex max-w-md flex-col items-start gap-4">
        <FormMessage ref={resultRef} tone="error">
          {INVALID_LINK}
        </FormMessage>
        <Button size="touch" onClick={() => openScreen('forgot-password')}>
          {ASK_NEW_RESET_LINK}
        </Button>
      </div>
    )
  }
  return (
    <form ref={formRef} noValidate onSubmit={submit} className="flex max-w-md flex-col gap-5">
      {formError && <FormMessage tone="error">{formError}</FormMessage>}
      <TextField
        label={NEW_PASSWORD_LABEL}
        type={showPassword ? 'text' : 'password'}
        autoComplete="new-password"
        hint={PASSWORD_HINT}
        value={values.password}
        onChange={(password) => setValues((v) => ({ ...v, password }))}
        error={errors.new_password}
        maxLength={128}
      />
      <TextField
        label={CONFIRM_NEW_PASSWORD_LABEL}
        type={showPassword ? 'text' : 'password'}
        autoComplete="new-password"
        value={values.confirm}
        onChange={(confirm) => setValues((v) => ({ ...v, confirm }))}
        error={errors.confirm}
        maxLength={128}
      />
      <label className="-mt-2 flex min-h-11 cursor-pointer items-center gap-3 self-start text-base has-focus-visible:outline-3 has-focus-visible:outline-offset-2 has-focus-visible:outline-ring">
        <input
          type="checkbox"
          checked={showPassword}
          onChange={(e) => setShowPassword(e.target.checked)}
          className="size-5 accent-primary focus-visible:outline-none"
        />
        {SHOW_PASSWORD}
      </label>
      <Button type="submit" size="touch" disabled={busy} className="self-start sm:min-w-48">
        {SAVE_NEW_PASSWORD}
      </Button>
    </form>
  )
}

export default EmailLinkPanel
