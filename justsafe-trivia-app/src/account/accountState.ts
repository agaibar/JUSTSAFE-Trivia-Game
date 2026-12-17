// The account state of this device. Pure, so its rules are tested without React.
//
// - checking: asking the backend whether someone is signed in;
// - unavailable: the backend cannot be reached — account features are off, the game is not;
// - guest: nobody is signed in (the default: playing never needs an account);
// - authenticated: signed in.
//
// The backend is only asked at start-up if someone signed in on this device before (a
// hint kept on the device, not the session itself: that is an HttpOnly cookie). A guest
// who never used an account therefore sends no request at all.
import type { Account } from '@/types/account'

export type AccountState =
  | { status: 'checking' }
  | { status: 'unavailable' }
  | { status: 'guest' }
  | { status: 'authenticated'; account: Account }

const SIGNED_IN_HINT = 'justsafe.account'

type HintStorage = Pick<Storage, 'getItem' | 'setItem' | 'removeItem'>

function deviceStorage(): HintStorage | undefined {
  try {
    return typeof window === 'undefined' ? undefined : window.localStorage
  } catch {
    return undefined
  }
}

export function wasSignedInHere(storage = deviceStorage()): boolean {
  try {
    return storage?.getItem(SIGNED_IN_HINT) === 'signed-in'
  } catch {
    return false
  }
}

export function rememberSignedIn(signedIn: boolean, storage = deviceStorage()): void {
  try {
    if (signedIn) storage?.setItem(SIGNED_IN_HINT, 'signed-in')
    else storage?.removeItem(SIGNED_IN_HINT)
  } catch {
    // Storage blocked (private window): the session check simply happens on demand.
  }
}

// The first access: the welcome with Continue as a guest / Sign in / Create account, shown
// once per visit (this tab: a reload does not ask again) when nobody is signed in. Not when
// the app is opened from an account email's link or a room's join link: those go straight
// to their screen.
const ENTRY_SHOWN = 'justsafe.entry'

function tabStorage(): HintStorage | undefined {
  try {
    return typeof window === 'undefined' ? undefined : window.sessionStorage
  } catch {
    return undefined
  }
}

export function entryShownThisVisit(storage = tabStorage()): boolean {
  try {
    return storage?.getItem(ENTRY_SHOWN) === 'shown'
  } catch {
    return false
  }
}

export function rememberEntryShown(storage = tabStorage()): void {
  try {
    storage?.setItem(ENTRY_SHOWN, 'shown')
  } catch {
    // Storage blocked: the welcome may simply show again on a reload.
  }
}

// Whether the welcome is due at start-up (still to be confirmed by the session: someone
// signed in does not see it).
export const entryDue = (input: { shownThisVisit: boolean; openedFromLink: boolean }) =>
  !input.shownThisVisit && !input.openedFromLink

export const initialAccountState = (signedInBefore: boolean): AccountState =>
  signedInBefore ? { status: 'checking' } : { status: 'guest' }

// The answer of a session check: the account, nobody, or no backend.
export function stateAfterSessionCheck(result: Account | null | 'unavailable'): AccountState {
  if (result === 'unavailable') return { status: 'unavailable' }
  return result ? { status: 'authenticated', account: result } : { status: 'guest' }
}

// A link from an account email opens the app at #verify-email/<uid>/<token> or
// #reset-password/<uid>/<token> (a fragment: never sent to a server or in a Referer).
export type AccountLink = { kind: 'verify-email' | 'reset-password'; uid: string; token: string }

const LINK = /^#(verify-email|reset-password)\/([A-Za-z0-9_-]{1,64})\/([A-Za-z0-9-]{1,128})\/?$/

export function parseAccountLink(hash: string): AccountLink | null {
  const match = LINK.exec(hash)
  return match ? { kind: match[1] as AccountLink['kind'], uid: match[2], token: match[3] } : null
}

// Signing out of this device (2026-12-09): the backend ends the session first; only then
// is the account forgotten here and the Welcome shown for whoever comes next (`signedOut`).
// A refusal or no answer rejects and changes nothing: the session goes on, and so does the
// account on this device (the caller says so) — never a "guest" with a session still open.
export async function signOutDevice(endSession: () => Promise<void>, signedOut: () => void): Promise<void> {
  await endSession()
  signedOut()
}

// Signing in from the form (2026-12-15): once the backend accepts it, the account is this
// device's (`signedIn`) and the form closes in the same update (`closeForm`). Signing in from
// the Welcome screen (as after signing out) also ends the Welcome, which moves the account
// dialog elsewhere in the page: a dialog mounted there anew, still on Sign in, would not know
// the form was its own and would say "An account is already signed in". A refusal rejects
// and changes nothing (the form says why).
export async function signInDevice<A>(startSession: () => Promise<A>, signedIn: (account: A) => A, closeForm: () => void) {
  const account = signedIn(await startSession())
  closeForm()
  return account
}

// The name an account brings to a game (One Device: Player 1), if any.
export function holderName(state: AccountState): string | undefined {
  return state.status === 'authenticated' ? state.account.profile.displayName.trim() || undefined : undefined
}
