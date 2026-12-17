import { useCallback, useEffect, useMemo, useState, type ReactNode } from 'react'
import { AccountContext, type AccountScreen } from '@/account/accountContext'
import {
  entryDue,
  entryShownThisVisit,
  parseAccountLink,
  initialAccountState,
  rememberEntryShown,
  rememberSignedIn,
  signInDevice,
  signOutDevice,
  stateAfterSessionCheck,
  wasSignedInHere,
  type AccountLink,
  type AccountState,
} from '@/account/accountState'
import { ACCOUNT_DELETED, SIGNED_IN, SIGNED_OUT } from '@/account/accountText'
import { forgetAllTickets } from '@/multiplayer/deviceTokens'
import { parseJoinLink } from '@/multiplayer/roomCode'
import * as api from '@/services/accountApi'
import { ApiError } from '@/services/apiClient'
import type { Account, Profile } from '@/types/account'

// The account of this device, beside the game, never inside it: the game reads nothing
// from here except Player 1's suggested name and whether to save a finished game.
function AccountProvider({ children }: { children: ReactNode }) {
  const [signedInBefore] = useState(wasSignedInHere)
  const [state, setState] = useState<AccountState>(() => initialAccountState(signedInBefore))
  // A link from an account email opens its screen: when the app starts on it, or when it
  // is opened in a tab where the app is already running (only the #fragment changes). The
  // token is then removed from the address bar and the history entry.
  const [link, setLink] = useState(() => takeAccountLink())
  // The first access (nobody signed in): the Welcome screen before Home. Someone who signed
  // in here before waits for the session check (App shows nothing meanwhile): signed in,
  // straight to Home.
  const [entryPending] = useState(() =>
    entryDue({
      shownThisVisit: entryShownThisVisit(),
      openedFromLink: link !== null || (typeof window !== 'undefined' && parseJoinLink(window.location.hash) !== null),
    }),
  )
  const [screen, openScreen] = useState<AccountScreen | null>(link?.kind ?? null)
  const [entry, setEntry] = useState(entryPending)
  useEffect(() => {
    if (entry) rememberEntryShown()
  }, [entry])
  useEffect(() => {
    const onHashChange = () => {
      const found = takeAccountLink()
      if (!found) return
      setLink(found)
      openScreen(found.kind)
    }
    window.addEventListener('hashchange', onHashChange)
    return () => window.removeEventListener('hashchange', onHashChange)
  }, [])
  const [announcement, setAnnouncement] = useState('')

  // A new account state; signed in (at start-up, or from the Welcome's Sign in / Create
  // account): the Welcome screen is over, on to Home.
  const settle = useCallback((next: AccountState) => {
    setState(next)
    if (next.status === 'authenticated') setEntry(false)
  }, [])

  const check = useCallback(async () => {
    setState((prev) => (prev.status === 'authenticated' ? prev : { status: 'checking' }))
    settle(await sessionState())
  }, [settle])

  // Only someone who signed in on this device before is checked at start-up (the state
  // already says "checking"): a guest sends nothing.
  useEffect(() => {
    if (!signedInBefore) return
    let current = true
    void sessionState().then((next) => current && settle(next))
    return () => {
      current = false
    }
  }, [signedInBefore, settle])

  // Keep the device hint in step (an unreachable backend changes nothing).
  useEffect(() => {
    if (state.status === 'authenticated') rememberSignedIn(true)
    if (state.status === 'guest') rememberSignedIn(false)
  }, [state.status])

  const signedIn = useCallback(
    (account: Account) => {
      settle({ status: 'authenticated', account })
      setAnnouncement(SIGNED_IN)
      return account
    },
    [settle],
  )

  const withProfile = useCallback((profile: Profile) => {
    setState((prev) => (prev.status === 'authenticated' ? { ...prev, account: { ...prev.account, profile } } : prev))
    return profile
  }, [])

  const value = useMemo(
    () => ({
      state,
      check,
      // Signed in from the form: its dialog closes in the same update (see signInDevice).
      signIn: (email: string, password: string) =>
        signInDevice(() => api.signIn({ email, password }), signedIn, () => openScreen(null)),
      register: async (email: string, password: string, displayName: string, privacyNoticeAccepted: boolean) => {
        const account = signedIn(await api.register({ email, password, displayName, privacyNoticeAccepted }))
        // Same update as the sign-in: the dialog goes straight to "Check your email".
        openScreen('check-email')
        return account
      },
      // Signed out: back to the Welcome screen (Continue as a guest, Sign in, Create
      // account), never straight on as a guest — the next person on a shared computer
      // chooses for themselves (2026-12-09). See signOutDevice.
      signOut: () =>
        signOutDevice(api.signOut, () => {
          forgetAllTickets()
          setState({ status: 'guest' })
          setEntry(true)
          setAnnouncement(SIGNED_OUT)
        }),
      deleteAccount: async (password: string) => {
        await api.deleteAccount(password)
        forgetAllTickets()
        setState({ status: 'guest' })
        // The session ended with the account: the Welcome screen, as after signing out.
        setEntry(true)
        setAnnouncement(ACCOUNT_DELETED)
      },
      updateProfile: async (changes: api.ProfileChanges) => withProfile(await api.updateProfile(changes)),
      uploadPhoto: async (file: File) => withProfile(await api.uploadPhoto(file)),
      removePhoto: async () => withProfile(await api.removePhoto()),
      verifyEmail: async (emailLink: AccountLink) => {
        await api.verifyEmail(emailLink)
        setState((prev) =>
          prev.status === 'authenticated' ? { ...prev, account: { ...prev.account, emailVerified: true } } : prev,
        )
      },
      resendVerification: () => api.resendVerification(),
      requestPasswordReset: (email: string) => api.requestPasswordReset(email),
      resetPassword: async (emailLink: AccountLink, newPassword: string) => {
        await api.resetPassword(emailLink, newPassword)
        // Every session of the account ends with a new password, this one included.
        setState((prev) => (prev.status === 'authenticated' ? { status: 'guest' } : prev))
      },
      link,
      screen,
      openScreen,
      announcement,
      entry,
      leaveEntry: () => setEntry(false),
    }),
    [state, check, signedIn, withProfile, screen, announcement, link, entry],
  )

  return <AccountContext.Provider value={value}>{children}</AccountContext.Provider>
}

// The account link in the address bar, if any, removed from it once read.
function takeAccountLink(): AccountLink | null {
  if (typeof window === 'undefined') return null
  const found = parseAccountLink(window.location.hash)
  if (found) window.history.replaceState(null, '', window.location.pathname + window.location.search)
  return found
}

// Who is signed in, as an account state (never throws).
async function sessionState(): Promise<AccountState> {
  try {
    return stateAfterSessionCheck(await api.getSession())
  } catch (error) {
    return stateAfterSessionCheck(error instanceof ApiError && error.kind === 'rejected' ? null : 'unavailable')
  }
}

export default AccountProvider
