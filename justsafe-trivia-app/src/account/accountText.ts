// All account wording and its small rules in one place (pure, tested): screen texts,
// user-facing error messages (never a technical error), form checks, how counts are
// written.
import { ApiError } from '@/services/apiClient'

// --- Entry points ---

export const SIGN_IN_TITLE = 'Sign in'
export const CREATE_ACCOUNT_TITLE = 'Create account'
export const PROFILE_TITLE = 'Profile'
export const ACCOUNT_PURPOSE = 'Save your finished games and see your progress. You can always play without an account.'
export const SIGN_IN_OR_CREATE = 'Sign in or create an account'
export const signedInAs = (name: string) => `Signed in as ${name}.`
// Sign in or Create account opened while an account is already signed in on this device:
// said plainly, with the way to another account (a shared computer, e.g. in a classroom,
// 2026-12-09), never a silent return to the account that was there. It names nobody: on a
// shared computer the next person must not learn whose account it is.
export const ALREADY_SIGNED_IN_TITLE = 'An account is already signed in'
export const ALREADY_SIGNED_IN = 'An account is currently active on this device.'
export const SIGN_OUT_TO_SWITCH = 'Sign out and use another account'
export const SIGN_OUT_TO_SWITCH_HINT = 'End the current session and sign in or create another account.'
export const CONTINUE_WITH_CURRENT = 'Continue with the current account'
export const CONTINUE_WITH_CURRENT_HINT = 'If this is your account, you can continue playing.'
export const CONTINUE_AS_GUEST = 'Continue as a guest'

// The first access (no account session): the Welcome screen with the three ways in, never an
// obligation — playing as a guest is the first choice.
export const ENTRY_TITLE = 'Welcome to JUSTSAFE Trivia'
export const ENTRY_INTRO = 'Explore climate knowledge, learn and build your resilience.'
export const ENTRY_GUEST_HINT = 'Play now. Your games are kept on this device.'
export const ENTRY_SIGN_IN_HINT = 'Use your JUSTSAFE Trivia account.'
export const ENTRY_CREATE_HINT = 'Save your finished games and see your progress.'
// Going on as a guest from the Welcome screen, confirmed (where the games are kept).
export const GUEST_CONFIRM_TITLE = 'Continue as a guest?'
export const GUEST_CONFIRM_EXPLANATION =
  'Your games and progress will be saved on this device. You can sign in or create an account later.'

// Signing out is confirmed first, and says that nothing is deleted.
export const SIGN_OUT_TITLE = 'Sign out?'
export const SIGN_OUT_EXPLANATION = 'You will be signed out, but your account and saved game data will not be deleted.'

// --- Forms ---

export const EMAIL_LABEL = 'Email'
// Creating an account: the email typed a second time, to catch a typing mistake (it is not
// a proof of the address: the verification email does that).
export const CONFIRM_EMAIL_LABEL = 'Confirm email'
export const CONFIRM_EMAIL_HINT = 'Type your email again. Pasting is turned off in this field.'
export const PASSWORD_LABEL = 'Password'
export const CONFIRM_PASSWORD_LABEL = 'Confirm password'
export const PASSWORD_HINT = 'At least 8 characters. Avoid common words or only numbers.'
export const SHOW_PASSWORD = 'Show password'
export const DISPLAY_NAME_LABEL = 'Display name (optional)'
export const DISPLAY_NAME_HINT = 'How your name appears in the game.'
export const SIGN_IN_BUTTON = 'Sign in'
export const CREATE_ACCOUNT_BUTTON = 'Create account'

// Creating an account: the Privacy Notice acknowledgement (a required, unticked box). The
// notice is the MVP draft (legal/privacyNotice.ts) until the data protection review.
export const PRIVACY_NOTICE_TITLE = 'Privacy Notice'
// The same version string as the backend's (backend/accounts/services.py).
export const PRIVACY_NOTICE_VERSION = 'mvp-draft-2026-11-27'
export const PRIVACY_ACK_LABEL = 'I have read the Privacy Notice and understand how my account data will be used.'
export const PRIVACY_ACK_REQUIRED = 'Required to create an account.'
export const PRIVACY_NOTICE_LINK = 'Read the Privacy Notice'
export const BACK_TO_CREATE_ACCOUNT = 'Back to create account'
export const PRIVACY_ACK_ERROR = 'To create an account, confirm that you have read the Privacy Notice.'
export const NEW_HERE = 'New here?'
export const HAVE_ACCOUNT = 'Already have an account?'
export const CHECKING_ACCOUNT = 'Checking your account…'

export const COUNTRY_LABEL = 'Country (optional)'
export const COUNTRY_NOT_SET = 'Not set'
export const BIRTH_YEAR_LABEL = 'Birth year (optional)'
export const BIRTH_YEAR_HINT = 'Only the year, for example 1990. Leave it empty if you prefer.'
export const SAVE_CHANGES = 'Save changes'
export const CHANGES_SAVED = 'Changes saved.'
export const ADD_PHOTO = 'Add photo'
export const CHANGE_PHOTO = 'Change photo'
export const REMOVE_PHOTO = 'Remove photo'
export const PHOTO_HINT = 'Optional. JPEG, PNG or WebP, up to 5 MB.'
export const UPLOADING_PHOTO = 'Uploading your photo…'
export const PHOTO_UPDATED = 'Photo updated.'
export const PHOTO_REMOVED = 'Photo removed.'

export const SIGN_OUT = 'Sign out'
export const DELETE_ACCOUNT = 'Delete account'
export const DELETE_ACCOUNT_EXPLANATION =
  'This deletes your account, your profile, your photo and all your saved games. It cannot be undone.'
export const DELETE_ACCOUNT_CONFIRM = 'Delete my account'
// The confirmation's title (a window of its own over the Profile, 2026-12-09).
export const DELETE_ACCOUNT_TITLE = 'Delete your account?'
export const DELETE_PASSWORD_LABEL = 'Your password, to confirm'
export const CANCEL = 'Cancel'
export const SIGNED_IN = 'You are signed in.'
// Announced as the Welcome screen returns (signing out leads there, 2026-12-09).
export const SIGNED_OUT = 'You are signed out.'
export const ACCOUNT_DELETED = 'Your account and its data have been deleted.'

// --- Email verification ---

export const CHECK_EMAIL_TITLE = 'Check your email'
export const checkEmailText = (email: string) =>
  `We have sent a verification link to ${email}. Open it to verify your account.`
export const CHECK_EMAIL_PLAY = 'You can play and save your games while your email is not verified yet.'
export const EMAIL_NOT_VERIFIED = 'Your email is not verified yet.'
export const RESEND_VERIFICATION = 'Send the verification email again'
export const VERIFICATION_SENT = 'We have sent you a new verification link.'
export const CONTINUE = 'Continue'
export const VERIFY_EMAIL_TITLE = 'Verify your email'
export const VERIFYING_EMAIL = 'Verifying your email…'
export const EMAIL_VERIFIED = 'Your email is verified.'
export const EMAIL_VERIFIED_DETAIL = 'Thank you. Your JUSTSAFE Trivia account is active.'
export const SIGN_IN_TO_RESEND = 'Sign in to send a new verification link.'

// --- Password reset ---

export const FORGOT_PASSWORD_LINK = 'Forgot your password?'
export const FORGOT_PASSWORD_TITLE = 'Forgot your password?'
export const FORGOT_PASSWORD_INTRO =
  'Enter the email of your account. We will send you a link to choose a new password.'
export const SEND_RESET_LINK = 'Send reset link'
// Always the same, whether or not the address has an account.
export const RESET_LINK_SENT = 'If an account exists for this email, we have sent you a password reset link.'
export const BACK_TO_SIGN_IN = 'Back to sign in'
export const RESET_PASSWORD_TITLE = 'Choose a new password'
export const NEW_PASSWORD_LABEL = 'New password'
export const CONFIRM_NEW_PASSWORD_LABEL = 'Confirm new password'
export const SAVE_NEW_PASSWORD = 'Save new password'
export const PASSWORD_CHANGED = 'Your password has been changed. You can now sign in with it.'
export const INVALID_LINK = 'This link is not valid any more. It may have expired or been used already.'
export const ASK_NEW_RESET_LINK = 'Ask for a new link'

export function newPasswordErrors(values: { password: string; confirm: string }): Record<string, string> {
  const errors: Record<string, string> = {}
  if (values.password.length < MIN_PASSWORD)
    errors.new_password = `The password needs at least ${MIN_PASSWORD} characters.`
  if (values.confirm !== values.password) errors.confirm = 'The two passwords are not the same.'
  return errors
}

export function emailErrors(email: string): Record<string, string> {
  return EMAIL_SHAPE.test(email.trim()) ? {} : { email: 'Enter your email address, for example name@example.org.' }
}

// --- Messages ---

export const ACCOUNTS_UNAVAILABLE = 'Accounts are not available right now. You can keep playing as a guest.'
export const TRY_AGAIN_BUTTON = 'Try again'
const TOO_MANY_ATTEMPTS = 'Too many attempts. Please wait a minute and try again.'
const SESSION_ENDED = 'Your session has ended. Please sign in again.'
const SOMETHING_WENT_WRONG = 'Something went wrong. Please try again.'
// The backend refused a change for its security token (CSRF), even after the client asked
// for a new one (apiClient): reloading starts the session over.
export const SESSION_NOT_CONFIRMED = 'Your session could not be confirmed. Please reload the page and try again.'
// Signing out refused or not reached: the session goes on, so the person is still signed in.
export const SIGN_OUT_FAILED = 'You are still signed in: signing out did not work. Please try again.'

export const GAME_NOT_SAVED = 'Your game could not be saved.'
export const DISMISS = 'Dismiss'

export type FormErrors = { form?: string; fields: Record<string, string> }

// Registration with an email that already has an account: the backend says so with a
// stable code (not its wording, which will be translated), and the form offers Sign in and
// Forgot your password? (a conscious MVP decision for usability).
export const isEmailRegistered = (error: unknown) =>
  error instanceof ApiError && error.kind === 'rejected' && (error.fields.code ?? []).includes('email_registered')

// A failed request as messages a person can act on. `fields` are the form's API field
// names; the backend's reasons for them are already written for people ("An account with
// this email already exists."). Anything else becomes one plain sentence.
export function formErrors(error: unknown, fields: readonly string[] = []): FormErrors {
  if (!(error instanceof ApiError) || error.kind === 'unavailable') return { form: ACCOUNTS_UNAVAILABLE, fields: {} }
  if (error.status === 429) return { form: TOO_MANY_ATTEMPTS, fields: {} }
  if (error.status === 403) {
    const csrf = error.fields.detail?.some((m) => m.startsWith('CSRF'))
    return { form: csrf ? SESSION_NOT_CONFIRMED : SESSION_ENDED, fields: {} }
  }
  const byField: Record<string, string> = {}
  for (const name of fields) if (error.fields[name]) byField[name] = error.fields[name].join(' ')
  const general = error.fields.non_field_errors?.join(' ')
  return { form: general ?? (Object.keys(byField).length === 0 ? SOMETHING_WENT_WRONG : undefined), fields: byField }
}

// --- Checks before sending ---

const EMAIL_SHAPE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
export const DISPLAY_NAME_MAX = 40
export const MIN_PASSWORD = 8

export function signInErrors(values: { email: string; password: string }): Record<string, string> {
  const errors: Record<string, string> = {}
  if (!EMAIL_SHAPE.test(values.email.trim())) errors.email = 'Enter your email address, for example name@example.org.'
  if (!values.password) errors.password = 'Enter your password.'
  return errors
}

export function registrationErrors(values: {
  email: string
  confirmEmail: string
  password: string
  confirm: string
  displayName: string
  privacyNoticeAccepted: boolean
}): Record<string, string> {
  const errors: Record<string, string> = {}
  if (!EMAIL_SHAPE.test(values.email.trim())) errors.email = 'Enter your email address, for example name@example.org.'
  // Exactly the same address (only spaces around it are ignored, as for the email).
  if (values.confirmEmail.trim() === '') errors.confirm_email = 'Type your email again to confirm it.'
  else if (values.confirmEmail.trim() !== values.email.trim()) errors.confirm_email = 'The two emails are not the same.'
  if (values.password.length < MIN_PASSWORD) errors.password = `The password needs at least ${MIN_PASSWORD} characters.`
  if (values.confirm !== values.password) errors.confirm = 'The two passwords are not the same.'
  if (values.displayName.trim().length > DISPLAY_NAME_MAX)
    errors.display_name = `The display name can have up to ${DISPLAY_NAME_MAX} characters.`
  if (!values.privacyNoticeAccepted) errors.privacy_notice_accepted = PRIVACY_ACK_ERROR
  return errors
}

// The birth year field: '' clears it; otherwise a whole year from 1900 to this year.
export function parseBirthYear(text: string, now = new Date()): { value: number | null } | { error: string } {
  const trimmed = text.trim()
  if (trimmed === '') return { value: null }
  const year = Number(trimmed)
  if (!/^\d{4}$/.test(trimmed) || year < 1900 || year > now.getFullYear()) {
    return { error: `Enter a year from 1900 to ${now.getFullYear()}, or leave it empty.` }
  }
  return { value: year }
}

// --- Statistics ---

export const STATISTICS_TITLE = 'Your statistics'
export const LOADING_PROGRESS = 'Loading your progress…'
export const PROGRESS_UNAVAILABLE = 'Your progress is not available right now.'
export const STAT_LABELS = {
  gamesPlayed: 'Games played',
  gamesWon: 'Games won',
  questionsAnswered: 'Questions answered',
  correctAnswers: 'Correct answers',
} as const

// The breakdowns each statistic opens (Profile).
export const STAT_BREAKDOWN = {
  byMode: 'Games by mode',
  answeredByCategory: 'Questions answered by category',
  correctByCategory: 'Correct answers by category',
  single: 'Single Player',
  oneDevice: 'Multiplayer · One device',
  multiDevice: 'Multiplayer · Multiple devices',
} as const

const COUNT = new Intl.NumberFormat('en')

// A count as shown: a whole number, never empty, negative or NaN.
export function formatCount(value: unknown): string {
  const n = typeof value === 'number' && Number.isFinite(value) && value > 0 ? Math.floor(value) : 0
  return COUNT.format(n)
}

// Profile: its Account section, the photo, and the checks made before sending.
export const ACCOUNT_SECTION_TITLE = 'Account'
export const PROFILE_PHOTO_ALT = 'Your profile photo'
export const PHOTO_WRONG_FILE = 'Choose a JPEG, PNG or WebP image of up to 5 MB.'
export const PASSWORD_REQUIRED = 'Enter your password.'
export const upToCharacters = (max: number) => `Up to ${max} characters.`
