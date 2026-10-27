import { useEffect, useRef, useState, type FormEvent } from 'react'
import { useAccount } from '@/account/accountContext'
import {
  ACCOUNT_PURPOSE,
  ACCOUNTS_UNAVAILABLE,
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
  registrationErrors,
  SHOW_PASSWORD,
  SIGN_IN_BUTTON,
  SIGN_IN_TITLE,
  signInErrors,
  TRY_AGAIN_BUTTON,
} from '@/account/accountText'
import FormMessage from '@/components/account/FormMessage'
import TextField from '@/components/account/TextField'
import ScreenDialog from '@/components/layout/ScreenDialog'
import { Button } from '@/components/ui/button'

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
  const { state, check, screen, openScreen } = useAccount()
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

  // Opening: ask the backend (availability, and the CSRF cookie the forms need).
  useEffect(() => {
    if (open && panel !== 'check-email' && state.status !== 'authenticated') void check()
    // Only when it opens.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open])

  // Signed in: this dialog's work is done (registering goes on to "Check your email").
  useEffect(() => {
    if ((panel === 'sign-in' || panel === 'create-account') && state.status === 'authenticated') openScreen(null)
  }, [panel, state.status, openScreen])

  const go = (next: PanelScreen) => {
    setSwitched(true)
    openScreen(next)
  }

  return (
    <ScreenDialog
      open={open}
      onOpenChange={(next) => !next && openScreen(null)}
      title={panel ? TITLES[panel] : SIGN_IN_TITLE}
      description={panel === 'sign-in' || panel === 'create-account' ? ACCOUNT_PURPOSE : undefined}
    >
      {panel === 'check-email' ? (
        <CheckEmail onContinue={() => openScreen(null)} />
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
            <Button size="touch" onClick={() => openScreen(null)}>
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
          onGuest={() => openScreen(null)}
        />
      )}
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
}

function AccountForm({ mode, initialEmail, focusEmail, onSwitch, onGuest }: AccountFormProps) {
  const { signIn, register } = useAccount()
  const creating = mode === 'create-account'
  const [values, setValues] = useState({ email: initialEmail, password: '', confirm: '', displayName: '' })
  // Creating an account with an email that already has one: offer the way forward.
  const [registered, setRegistered] = useState(false)
  const [showPassword, setShowPassword] = useState(false)
  const [errors, setErrors] = useState<Record<string, string>>({})
  const [formError, setFormError] = useState<string>()
  const [busy, setBusy] = useState(false)
  const emailRef = useRef<HTMLInputElement>(null)
  const formRef = useRef<HTMLFormElement>(null)
  const formErrorRef = useRef<HTMLParagraphElement>(null)

  useEffect(() => {
    if (focusEmail) emailRef.current?.focus()
    // On mount only (this form is remounted for each mode).
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  const set = (field: keyof typeof values) => (value: string) => setValues((v) => ({ ...v, [field]: value }))

  const focusFirstError = () =>
    requestAnimationFrame(() => formRef.current?.querySelector<HTMLInputElement>('[aria-invalid="true"]')?.focus())

  const submit = async (event: FormEvent) => {
    event.preventDefault()
    setFormError(undefined)
    setRegistered(false)
    const found = creating ? registrationErrors(values) : signInErrors(values)
    setErrors(found)
    if (Object.keys(found).length > 0) return focusFirstError()
    setBusy(true)
    try {
      const email = values.email.trim()
      if (creating) await register(email, values.password, values.displayName.trim())
      else await signIn(email, values.password)
    } catch (error) {
      const messages = formErrors(error, ['email', 'password', 'display_name'])
      setErrors(messages.fields)
      setFormError(messages.form)
      setRegistered(creating && isEmailRegistered(error))
      if (messages.form) requestAnimationFrame(() => formErrorRef.current?.focus())
      else focusFirstError()
    } finally {
      setBusy(false)
    }
  }

  return (
    <form ref={formRef} noValidate onSubmit={submit} className="flex max-w-md flex-col gap-5">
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
      />
      {registered && (
        <p className="-mt-3 flex flex-wrap items-center gap-x-4">
          <LinkButton onClick={() => onSwitch('sign-in', values.email)}>{SIGN_IN_BUTTON}</LinkButton>
          <LinkButton onClick={() => onSwitch('forgot-password', values.email)}>{FORGOT_PASSWORD_LINK}</LinkButton>
        </p>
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

      <Button type="submit" size="touch" disabled={busy} className="self-start sm:min-w-48">
        {creating ? CREATE_ACCOUNT_BUTTON : SIGN_IN_BUTTON}
      </Button>
      {!creating && (
        <p className="-mt-2">
          <LinkButton onClick={() => onSwitch('forgot-password', values.email)}>{FORGOT_PASSWORD_LINK}</LinkButton>
        </p>
      )}

      <div className="flex flex-col gap-2 border-t border-border pt-5">
        <p className="flex flex-wrap items-center gap-x-2">
          <span className="text-muted-foreground">{creating ? HAVE_ACCOUNT : NEW_HERE}</span>
          <LinkButton onClick={() => onSwitch(creating ? 'sign-in' : 'create-account', values.email)}>
            {creating ? SIGN_IN_BUTTON : CREATE_ACCOUNT_BUTTON}
          </LinkButton>
        </p>
        <p>
          <LinkButton onClick={onGuest}>{CONTINUE_AS_GUEST}</LinkButton>
        </p>
      </div>
    </form>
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

function LinkButton({ onClick, children }: { onClick: () => void; children: string }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="inline-flex min-h-11 items-center rounded-md px-1 text-base font-semibold text-primary underline underline-offset-4 hover:no-underline focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-ring"
    >
      {children}
    </button>
  )
}

export default SignInPanel
