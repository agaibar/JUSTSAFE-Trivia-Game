import { useEffect, useId, useRef, useState, type FormEvent } from 'react'
import { useAccount } from '@/account/accountContext'
import { openedNotice, PRIVACY_ACKNOWLEDGEMENT_START, setAcknowledged } from '@/account/privacyAcknowledgementState'
import {
  ACCOUNT_PURPOSE,
  ACCOUNTS_UNAVAILABLE,
  ALREADY_SIGNED_IN,
  ALREADY_SIGNED_IN_TITLE,
  CONTINUE_WITH_CURRENT,
  CONTINUE_WITH_CURRENT_HINT,
  SIGN_OUT_FAILED,
  SIGN_OUT_TO_SWITCH,
  SIGN_OUT_TO_SWITCH_HINT,
  BACK_TO_CREATE_ACCOUNT,
  BACK_TO_SIGN_IN,
  CHECK_EMAIL_PLAY,
  CHECK_EMAIL_TITLE,
  CHECKING_ACCOUNT,
  checkEmailText,
  CONTINUE,
  emailErrors,
  FORGOT_PASSWORD_INTRO,
  FORGOT_PASSWORD_LINK,
  FORGOT_PASSWORD_TITLE,
  RESEND_VERIFICATION,
  RESET_LINK_SENT,
  SEND_RESET_LINK,
  VERIFICATION_SENT,
  CONFIRM_EMAIL_HINT,
  CONFIRM_EMAIL_LABEL,
  CONFIRM_PASSWORD_LABEL,
  CONTINUE_AS_GUEST,
  CREATE_ACCOUNT_BUTTON,
  CREATE_ACCOUNT_TITLE,
  DISPLAY_NAME_HINT,
  DISPLAY_NAME_LABEL,
  DISPLAY_NAME_MAX,
  EMAIL_LABEL,
  formErrors,
  HAVE_ACCOUNT,
  isEmailRegistered,
  NEW_HERE,
  PASSWORD_HINT,
  PASSWORD_LABEL,
  PRIVACY_NOTICE_TITLE,
  registrationErrors,
  SHOW_PASSWORD,
  SIGN_IN_BUTTON,
  SIGN_IN_TITLE,
  signInErrors,
  TRY_AGAIN_BUTTON,
} from '@/account/accountText'
import FormMessage from '@/components/account/FormMessage'
import GuestConfirmDialog from '@/components/account/GuestConfirmDialog'
import PrivacyAcknowledgement from '@/components/account/PrivacyAcknowledgement'
import TextField from '@/components/account/TextField'
import PrivacyNoticeContent from '@/legal/PrivacyNoticeContent'
import ScreenDialog from '@/components/layout/ScreenDialog'
import { Button } from '@/components/ui/button'
import { cn } from '@/lib/utils'

type Mode = 'sign-in' | 'create-account'
type PanelScreen = Mode | 'forgot-password' | 'check-email'

const TITLES: Record<PanelScreen, string> = {
  'sign-in': SIGN_IN_TITLE,
  'create-account': CREATE_ACCOUNT_TITLE,
  'forgot-password': FORGOT_PASSWORD_TITLE,
  'check-email': CHECK_EMAIL_TITLE,
}

// Sign in, Create account, Forgot your password? and, after creating an account, Check
// your email: one dialog with short steps, so moving between them keeps the focus in
// place. Nothing here is required to play: Back or "Continue as a guest" return to the
// game. When the backend cannot be reached, it says so plainly.
function SignInPanel() {
  const { state, check, screen, openScreen, leaveEntry } = useAccount()
  // "Continue as a guest": confirmed first, as on the Welcome screen (GuestConfirmDialog,
  // over this dialog: Cancel or Escape finds the form as it was); then on to Home as a
  // guest.
  const [confirmingGuest, setConfirmingGuest] = useState(false)
  const asGuest = () => setConfirmingGuest(true)
  const continueAsGuest = () => {
    setConfirmingGuest(false)
    openScreen(null)
    leaveEntry()
  }
  const panel = screen !== null && screen in TITLES ? (screen as PanelScreen) : null
  const open = panel !== null
  const mode: Mode = panel === 'create-account' ? 'create-account' : 'sign-in'
  // After switching between the two forms, focus goes to Email (not on the first opening).
  const [switched, setSwitched] = useState(false)
  // The email typed so far, kept when moving between the steps (e.g. from "This email is
  // already registered" to Sign in or Forgot your password?).
  const [typedEmail, setTypedEmail] = useState('')
  useEffect(() => {
    if (!open) {
      setSwitched(false)
      setTypedEmail('')
    }
  }, [open])
  // Creating an account: the Privacy Notice shown in place of the form (which keeps what
  // was typed), until "Back to create account".
  const [readingNotice, setReadingNotice] = useState(false)
  useEffect(() => setReadingNotice(false), [panel])
  const reading = readingNotice && panel === 'create-account'

  // Opening: ask the backend (availability, and the CSRF token the forms need).
  useEffect(() => {
    if (open && panel !== 'check-email' && state.status !== 'authenticated') void check()
    // Only when it opens.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open])

  // This dialog's own form sent a sign-in or a registration (set before it is sent): the
  // account that follows is the one asked for. Any other signed-in account was already
  // here (2026-12-09): shown as such, with Continue or Sign out (SignedInAlready).
  const [submittedHere, setSubmittedHere] = useState(false)
  useEffect(() => {
    if (!open) setSubmittedHere(false)
  }, [open])
  const alreadySignedIn =
    (panel === 'sign-in' || panel === 'create-account') && state.status === 'authenticated' && !submittedHere

  // Signed in from this form: this dialog's work is done (registering goes on to "Check
  // your email").
  useEffect(() => {
    if ((panel === 'sign-in' || panel === 'create-account') && state.status === 'authenticated' && submittedHere) {
      openScreen(null)
    }
  }, [panel, state.status, submittedHere, openScreen])

  const go = (next: PanelScreen) => {
    setSwitched(true)
    openScreen(next)
  }

  return (
    <ScreenDialog
      open={open}
      onOpenChange={(next) => !next && openScreen(null)}
      title={
        reading ? PRIVACY_NOTICE_TITLE : alreadySignedIn ? ALREADY_SIGNED_IN_TITLE : panel ? TITLES[panel] : SIGN_IN_TITLE
      }
      description={
        !reading && !alreadySignedIn && (panel === 'sign-in' || panel === 'create-account') ? ACCOUNT_PURPOSE : undefined
      }
      onBack={reading ? () => setReadingNotice(false) : undefined}
      backLabel={reading ? BACK_TO_CREATE_ACCOUNT : undefined}
      // The forms (and Forgot your password?) close only through Back or a choice made in
      // them, never by a stray click outside or Escape, which lost what was typed
      // (2026-12-09). "Check your email", only read, closes as any panel.
      dismissible={panel === 'check-email'}
      // The notice opens at its beginning, whatever the form was scrolled to; Back finds
      // the form where it was.
      scrollKey={reading ? 'privacy-notice' : (panel ?? undefined)}
      // Denser on a laptop's window (2026-11-23): the panel as tall as the window allows
      // and a little less air around the form, so Sign in is seen whole and Create account
      // shows more before scrolling. Type and controls keep their size.
      className="sm:max-h-[calc(100svh-2rem)]"
      // Sign in on a short window (2026-11-24): a little less air still (around the form and
      // under its description), so the form with a validation message under each field is
      // seen whole, without scrolling (1280×584).
      bodyClassName={panel === 'sign-in' || panel === null ? 'h-short:py-2 h-short:[&>p:first-child]:mb-3' : 'h-short:py-4'}
    >
      {panel === 'check-email' ? (
        <CheckEmail onContinue={() => openScreen(null)} />
      ) : alreadySignedIn ? (
        <SignedInAlready
          onContinue={() => openScreen(null)}
          // The form follows: the focus goes to its Email field.
          onSignedOut={() => setSwitched(true)}
        />
      ) : state.status === 'checking' ? (
        <p role="status" className="text-muted-foreground">
          {CHECKING_ACCOUNT}
        </p>
      ) : state.status === 'unavailable' ? (
        <div className="flex flex-col items-start gap-4">
          <FormMessage tone="error">{ACCOUNTS_UNAVAILABLE}</FormMessage>
          <div className="flex flex-wrap gap-3">
            <Button size="touch" variant="outline" onClick={() => void check()}>
              {TRY_AGAIN_BUTTON}
            </Button>
            <Button size="touch" aria-haspopup="dialog" onClick={asGuest}>
              {CONTINUE_AS_GUEST}
            </Button>
          </div>
        </div>
      ) : panel === 'forgot-password' ? (
        <ForgotPasswordForm initialEmail={typedEmail} focusEmail={switched} onBack={() => go('sign-in')} />
      ) : (
        <AccountForm
          key={mode}
          mode={mode}
          initialEmail={typedEmail}
          focusEmail={switched}
          onSwitch={(next, email) => {
            setTypedEmail(email)
            go(next)
          }}
          onGuest={asGuest}
          onSubmitting={() => setSubmittedHere(true)}
          readingNotice={reading}
          onReadNotice={setReadingNotice}
        />
      )}
      <GuestConfirmDialog open={confirmingGuest} onOpenChange={setConfirmingGuest} onContinue={continueAsGuest} />
    </ScreenDialog>
  )
}

type AccountFormProps = {
  mode: Mode
  initialEmail: string
  focusEmail: boolean
  // Moves to another step, taking the email typed so far.
  onSwitch: (screen: PanelScreen, email: string) => void
  onGuest: () => void
  // Called just before a sign-in or a registration is sent.
  onSubmitting: () => void
  // Creating an account: the Privacy Notice is shown instead of the form.
  readingNotice: boolean
  onReadNotice: (reading: boolean) => void
}

function AccountForm({
  mode,
  initialEmail,
  focusEmail,
  onSwitch,
  onGuest,
  onSubmitting,
  readingNotice,
  onReadNotice,
}: AccountFormProps) {
  const { signIn, register } = useAccount()
  const creating = mode === 'create-account'
  const [values, setValues] = useState({
    email: initialEmail,
    confirmEmail: '',
    password: '',
    confirm: '',
    displayName: '',
  })
  // Creating an account: the Privacy Notice box, never ticked in advance, and only once the
  // notice has been opened (kept here, so it survives the notice shown in the form's place).
  const [privacyAck, setPrivacyAck] = useState(PRIVACY_ACKNOWLEDGEMENT_START)
  const privacyNoticeAccepted = privacyAck.checked
  // Creating an account with an email that already has one: offer the way forward.
  const [registered, setRegistered] = useState(false)
  const [showPassword, setShowPassword] = useState(false)
  const [errors, setErrors] = useState<Record<string, string>>({})
  const [formError, setFormError] = useState<string>()
  const [busy, setBusy] = useState(false)
  const emailRef = useRef<HTMLInputElement>(null)
  const formRef = useRef<HTMLFormElement>(null)
  const formErrorRef = useRef<HTMLParagraphElement>(null)
  const confirmEmailRef = useRef<HTMLInputElement>(null)
  const noticeButtonRef = useRef<HTMLButtonElement>(null)

  useEffect(() => {
    if (focusEmail) emailRef.current?.focus()
    // On mount only (this form is remounted for each mode).
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  // Back from the Privacy Notice: the focus returns to "Read the Privacy Notice".
  const wasReading = useRef(false)
  useEffect(() => {
    if (wasReading.current && !readingNotice) noticeButtonRef.current?.focus()
    wasReading.current = readingNotice
  }, [readingNotice])

  // Confirm email is typed, never pasted or dropped (a typing mistake copied twice would
  // pass): paste and drop events are refused, and so is any other input that inserts a
  // pasted text (e.g. a phone keyboard's clipboard: `beforeinput`).
  useEffect(() => {
    const input = confirmEmailRef.current
    if (!input) return
    const refuse = (event: InputEvent) => {
      if (event.inputType.startsWith('insertFromPaste') || event.inputType === 'insertFromDrop') event.preventDefault()
    }
    input.addEventListener('beforeinput', refuse)
    return () => input.removeEventListener('beforeinput', refuse)
  }, [creating, readingNotice])

  const set = (field: keyof typeof values) => (value: string) => setValues((v) => ({ ...v, [field]: value }))

  // The Privacy Notice box cannot take the focus before the notice has been opened: then
  // the focus goes to its way, "Read the Privacy Notice".
  const focusFirstError = () =>
    requestAnimationFrame(() => {
      const first = formRef.current?.querySelector<HTMLInputElement>('[aria-invalid="true"]')
      if (first?.disabled) noticeButtonRef.current?.focus()
      else first?.focus()
    })

  const submit = async (event: FormEvent) => {
    event.preventDefault()
    setFormError(undefined)
    setRegistered(false)
    const found = creating ? registrationErrors({ ...values, privacyNoticeAccepted }) : signInErrors(values)
    setErrors(found)
    if (Object.keys(found).length > 0) return focusFirstError()
    setBusy(true)
    onSubmitting()
    try {
      const email = values.email.trim()
      if (creating) await register(email, values.password, values.displayName.trim(), privacyNoticeAccepted)
      else await signIn(email, values.password)
    } catch (error) {
      const messages = formErrors(error, ['email', 'password', 'display_name', 'privacy_notice_accepted'])
      setErrors(messages.fields)
      setFormError(messages.form)
      setRegistered(creating && isEmailRegistered(error))
      if (messages.form) requestAnimationFrame(() => formErrorRef.current?.focus())
      else focusFirstError()
    } finally {
      setBusy(false)
    }
  }

  if (creating && readingNotice) return <PrivacyNoticeStep />

  return (
    // Sign in (2026-11-24): the fields keep their width (max-w-md), but an error under one
    // may use the panel's width, so "Enter your email address, for example …" stays on one
    // line instead of wrapping under a narrow field and pushing the form down.
    <form
      ref={formRef}
      noValidate
      onSubmit={submit}
      // Phones (mobile review, 2026-11-24): less air between the fields, so an error under one
      // rarely pushes Sign in out of the window.
      className={cn('flex flex-col gap-5 max-sm:gap-3.5', creating ? 'max-w-md h-short:sm:gap-4' : 'max-w-2xl h-short:sm:gap-2.5')}
    >
      {formError && (
        <FormMessage ref={formErrorRef} tone="error">
          {formError}
        </FormMessage>
      )}
      <TextField
        label={EMAIL_LABEL}
        type="email"
        autoComplete="email"
        inputMode="email"
        value={values.email}
        onChange={set('email')}
        error={errors.email}
        inputRef={emailRef}
        maxLength={254}
        inputClassName={creating ? undefined : 'max-w-md'}
      />
      {registered && (
        <p className="-mt-3 flex flex-wrap items-center gap-x-4">
          <LinkButton onClick={() => onSwitch('sign-in', values.email)}>{SIGN_IN_BUTTON}</LinkButton>
          <LinkButton onClick={() => onSwitch('forgot-password', values.email)}>{FORGOT_PASSWORD_LINK}</LinkButton>
        </p>
      )}
      {creating && (
        <TextField
          label={CONFIRM_EMAIL_LABEL}
          hint={CONFIRM_EMAIL_HINT}
          type="email"
          // Typed again by hand: no suggestions from the browser either.
          autoComplete="off"
          inputMode="email"
          value={values.confirmEmail}
          onChange={set('confirmEmail')}
          onPaste={(event) => event.preventDefault()}
          onDrop={(event) => event.preventDefault()}
          error={errors.confirm_email}
          inputRef={confirmEmailRef}
          maxLength={254}
        />
      )}
      <TextField
        label={PASSWORD_LABEL}
        type={showPassword ? 'text' : 'password'}
        autoComplete={creating ? 'new-password' : 'current-password'}
        hint={creating ? PASSWORD_HINT : undefined}
        value={values.password}
        onChange={set('password')}
        error={errors.password}
        maxLength={128}
        inputClassName={creating ? undefined : 'max-w-md'}
      />
      {creating && (
        <TextField
          label={CONFIRM_PASSWORD_LABEL}
          type={showPassword ? 'text' : 'password'}
          autoComplete="new-password"
          value={values.confirm}
          onChange={set('confirm')}
          error={errors.confirm}
          maxLength={128}
        />
      )}
      <label className="-mt-2 flex min-h-11 cursor-pointer items-center gap-3 self-start text-base has-focus-visible:outline-3 has-focus-visible:outline-offset-2 has-focus-visible:outline-ring">
        <input
          type="checkbox"
          checked={showPassword}
          onChange={(e) => setShowPassword(e.target.checked)}
          className="size-5 accent-primary focus-visible:outline-none"
        />
        {SHOW_PASSWORD}
      </label>
      {creating && (
        <TextField
          label={DISPLAY_NAME_LABEL}
          hint={DISPLAY_NAME_HINT}
          autoComplete="nickname"
          value={values.displayName}
          onChange={set('displayName')}
          error={errors.display_name}
          maxLength={DISPLAY_NAME_MAX}
        />
      )}
      {creating && (
        <PrivacyAcknowledgement
          checked={privacyNoticeAccepted}
          noticeOpened={privacyAck.noticeOpened}
          onChange={(checked) => {
            setPrivacyAck((current) => setAcknowledged(current, checked))
            // Ticked: its error goes at once.
            if (checked)
              setErrors((current) => {
                const rest = { ...current }
                delete rest.privacy_notice_accepted
                return rest
              })
          }}
          onReadNotice={() => {
            setPrivacyAck(openedNotice)
            onReadNotice(true)
          }}
          noticeButtonRef={noticeButtonRef}
          error={errors.privacy_notice_accepted}
        />
      )}

      {/* Forgot your password? beside Sign in when there is room (under it otherwise). */}
      <div className="flex flex-wrap items-center gap-x-5 gap-y-2">
        <Button type="submit" size="touch" disabled={busy} className="self-start sm:min-w-48">
          {creating ? CREATE_ACCOUNT_BUTTON : SIGN_IN_BUTTON}
        </Button>
        {!creating && (
          <LinkButton onClick={() => onSwitch('forgot-password', values.email)}>{FORGOT_PASSWORD_LINK}</LinkButton>
        )}
      </div>

      {/* The other ways (the other form, or playing as a guest): on one row from tablets. */}
      <div
        className={cn(
          'flex flex-col gap-2 border-t border-border pt-5 max-sm:gap-0 max-sm:pt-3 sm:flex-row sm:flex-wrap sm:items-center sm:gap-x-6',
          creating ? 'h-short:sm:pt-4' : 'max-w-md h-short:sm:pt-2.5',
        )}
      >
        <p className="flex flex-wrap items-center gap-x-2">
          <span className="text-muted-foreground">{creating ? HAVE_ACCOUNT : NEW_HERE}</span>
          <LinkButton onClick={() => onSwitch(creating ? 'sign-in' : 'create-account', values.email)}>
            {creating ? SIGN_IN_BUTTON : CREATE_ACCOUNT_BUTTON}
          </LinkButton>
        </p>
        <p>
          <LinkButton onClick={onGuest} dialog>
            {CONTINUE_AS_GUEST}
          </LinkButton>
        </p>
      </div>
    </form>
  )
}

// The Privacy Notice within Create account, in place of the form (which keeps what was
// typed). One way back, always in view: the dialog's header ("Back to create account",
// Escape too), which returns to the form, on the notice's link. The notice is read, not
// confirmed: no "Done" at its end. Reading it ticks nothing: the box is ticked, or not,
// in the form itself.
function PrivacyNoticeStep() {
  // The focus starts on the notice, so it is read from its beginning. Without scrolling:
  // the panel already shows the notice from its top (ScreenDialog's scrollKey); focusing
  // a block taller than the panel would otherwise scroll it to the block's edge.
  const startRef = useRef<HTMLDivElement>(null)
  useEffect(() => {
    startRef.current?.focus({ preventScroll: true })
  }, [])
  return (
    <div className="max-w-prose">
      <div
        ref={startRef}
        tabIndex={-1}
        // The notice holds nothing to tab to, and the way back is above it: Tab (or
        // Shift+Tab) from it goes to the header's Back, never stays on the text.
        onKeyDown={(event) => {
          if (event.key !== 'Tab' || event.target !== event.currentTarget) return
          const back = event.currentTarget.closest('[role="dialog"]')?.querySelector<HTMLElement>('button')
          if (!back) return
          event.preventDefault()
          back.focus()
        }}
        className="outline-none"
      >
        <PrivacyNoticeContent headingLevel={3} />
      </div>
    </div>
  )
}

// Right after creating an account: where the link went, that playing goes on meanwhile,
// and a way to send it again.
function CheckEmail({ onContinue }: { onContinue: () => void }) {
  const { state, resendVerification } = useAccount()
  const email = state.status === 'authenticated' ? state.account.email : ''
  const [message, setMessage] = useState<{ tone: 'error' | 'success'; text: string } | null>(null)
  const [busy, setBusy] = useState(false)

  const resend = async () => {
    setBusy(true)
    setMessage(null)
    try {
      await resendVerification()
      setMessage({ tone: 'success', text: VERIFICATION_SENT })
    } catch (error) {
      setMessage({ tone: 'error', text: formErrors(error).form ?? ACCOUNTS_UNAVAILABLE })
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="flex max-w-md flex-col items-start gap-4">
      <p className="text-lg">{checkEmailText(email)}</p>
      <p className="text-muted-foreground">{CHECK_EMAIL_PLAY}</p>
      <Button size="touch" onClick={onContinue} className="sm:min-w-48">
        {CONTINUE}
      </Button>
      <Button variant="outline" size="touch" disabled={busy} onClick={() => void resend()}>
        {RESEND_VERIFICATION}
      </Button>
      {message && <FormMessage tone={message.tone}>{message.text}</FormMessage>}
    </div>
  )
}

// Sign in or Create account opened while an account is still signed in on this device (a
// shared computer, 2026-12-09) — rare since signing out leads to the Welcome screen, but
// possible (e.g. the device's storage cleared while the session lives on the server). It
// names nobody, so the next person learns nothing of whose account it is. Signing out to
// use another account comes first (it is what Sign in / Create account was opened for);
// Continue is for the account's owner. The account changes only once the backend has
// ended the session; otherwise it says so.
type SignedInAlreadyProps = { onContinue: () => void; onSignedOut: () => void }

function SignedInAlready({ onContinue, onSignedOut }: SignedInAlreadyProps) {
  const { signOut } = useAccount()
  const [busy, setBusy] = useState(false)
  const [failed, setFailed] = useState(false)
  const failedRef = useRef<HTMLParagraphElement>(null)
  const switchHintId = useId()
  const continueHintId = useId()

  const switchAccount = async () => {
    setBusy(true)
    setFailed(false)
    try {
      await signOut()
      onSignedOut()
    } catch {
      setFailed(true)
      setBusy(false)
      requestAnimationFrame(() => failedRef.current?.focus())
    }
  }

  return (
    <div className="flex max-w-md flex-col items-start gap-5">
      <p className="text-lg">{ALREADY_SIGNED_IN}</p>
      <div className="flex flex-col items-start gap-2">
        <Button
          size="touch"
          disabled={busy}
          aria-describedby={switchHintId}
          className="h-auto min-h-12 py-3 text-left whitespace-normal"
          onClick={() => void switchAccount()}
        >
          {SIGN_OUT_TO_SWITCH}
        </Button>
        <p id={switchHintId} className="text-muted-foreground">
          {SIGN_OUT_TO_SWITCH_HINT}
        </p>
      </div>
      <div className="flex flex-col items-start gap-2">
        <Button
          variant="outline"
          size="touch"
          aria-describedby={continueHintId}
          className="h-auto min-h-12 py-3 text-left whitespace-normal"
          onClick={onContinue}
        >
          {CONTINUE_WITH_CURRENT}
        </Button>
        <p id={continueHintId} className="text-muted-foreground">
          {CONTINUE_WITH_CURRENT_HINT}
        </p>
      </div>
      {failed && (
        <FormMessage ref={failedRef} tone="error">
          {SIGN_OUT_FAILED}
        </FormMessage>
      )}
    </div>
  )
}

// Forgot your password? The answer is always the same sentence, whether or not the
// address has an account.
type ForgotPasswordFormProps = { initialEmail: string; focusEmail: boolean; onBack: () => void }

function ForgotPasswordForm({ initialEmail, focusEmail, onBack }: ForgotPasswordFormProps) {
  const { requestPasswordReset } = useAccount()
  const [email, setEmail] = useState(initialEmail)
  const [error, setError] = useState<string>()
  const [result, setResult] = useState<{ tone: 'error' | 'success'; text: string } | null>(null)
  const [busy, setBusy] = useState(false)
  const emailRef = useRef<HTMLInputElement>(null)
  const resultRef = useRef<HTMLParagraphElement>(null)

  useEffect(() => {
    if (focusEmail) emailRef.current?.focus()
    // On mount only.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  const submit = async (event: FormEvent) => {
    event.preventDefault()
    setResult(null)
    const found = emailErrors(email).email
    setError(found)
    if (found) return emailRef.current?.focus()
    setBusy(true)
    try {
      await requestPasswordReset(email.trim())
      setResult({ tone: 'success', text: RESET_LINK_SENT })
    } catch (failure) {
      const messages = formErrors(failure, ['email'])
      setResult({ tone: 'error', text: messages.fields.email ?? messages.form ?? ACCOUNTS_UNAVAILABLE })
    } finally {
      setBusy(false)
      requestAnimationFrame(() => resultRef.current?.focus())
    }
  }

  return (
    <form noValidate onSubmit={submit} className="flex max-w-md flex-col gap-5">
      <p>{FORGOT_PASSWORD_INTRO}</p>
      <TextField
        label={EMAIL_LABEL}
        type="email"
        autoComplete="email"
        inputMode="email"
        value={email}
        onChange={setEmail}
        error={error}
        inputRef={emailRef}
        maxLength={254}
      />
      <Button type="submit" size="touch" disabled={busy} className="self-start sm:min-w-48">
        {SEND_RESET_LINK}
      </Button>
      {result && (
        <FormMessage ref={resultRef} tone={result.tone}>
          {result.text}
        </FormMessage>
      )}
      <p className="border-t border-border pt-5">
        <LinkButton onClick={onBack}>{BACK_TO_SIGN_IN}</LinkButton>
      </p>
    </form>
  )
}

// dialog: it opens one (the guest confirmation).
function LinkButton({ onClick, dialog, children }: { onClick: () => void; dialog?: boolean; children: string }) {
  return (
    <button
      type="button"
      aria-haspopup={dialog ? 'dialog' : undefined}
      onClick={onClick}
      className="inline-flex min-h-11 items-center rounded-md px-1 text-base font-semibold text-primary underline underline-offset-4 hover:no-underline focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-ring"
    >
      {children}
    </button>
  )
}

export default SignInPanel
