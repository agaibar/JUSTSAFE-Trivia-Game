import { createContext, useContext } from 'react'
import type { AccountLink, AccountState } from '@/account/accountState'
import type { ProfileChanges } from '@/services/accountApi'
import type { Account, Profile } from '@/types/account'

export type AccountScreen =
  | 'sign-in'
  | 'create-account'
  | 'check-email' // right after creating an account
  | 'forgot-password'
  | 'verify-email' // opened from the verification email's link
  | 'reset-password' // opened from the reset email's link
  | 'profile'

export interface AccountContextValue {
  state: AccountState
  // Asks the backend who is signed in (opening Sign in, "Try again").
  check: () => Promise<void>
  // These throw ApiError on failure (the forms turn it into messages: accountText).
  signIn: (email: string, password: string) => Promise<Account>
  // `privacyNoticeAccepted`: the person ticked the Privacy Notice box (required).
  register: (email: string, password: string, displayName: string, privacyNoticeAccepted: boolean) => Promise<Account>
  signOut: () => Promise<void>
  deleteAccount: (password: string) => Promise<void>
  updateProfile: (changes: ProfileChanges) => Promise<Profile>
  uploadPhoto: (file: File) => Promise<Profile>
  removePhoto: () => Promise<Profile>
  verifyEmail: (link: AccountLink) => Promise<void>
  resendVerification: () => Promise<void>
  requestPasswordReset: (email: string) => Promise<void>
  resetPassword: (link: AccountLink, newPassword: string) => Promise<void>
  // The link the app was opened with (verification or reset), if any.
  link: AccountLink | null
  // One account screen at a time (Sign in, Create account, Profile), over any screen.
  screen: AccountScreen | null
  openScreen: (screen: AccountScreen | null) => void
  // The last change of account, for a polite announcement ("You are signed in.").
  announcement: string
  // The first access (nobody signed in): the Welcome screen is shown before Home, with
  // Continue as a guest, Sign in and Create account. Ends by itself once signed in.
  entry: boolean
  leaveEntry: () => void
}

export const AccountContext = createContext<AccountContextValue | null>(null)

export function useAccount(): AccountContextValue {
  const value = useContext(AccountContext)
  if (!value) throw new Error('useAccount must be used inside AccountProvider')
  return value
}
