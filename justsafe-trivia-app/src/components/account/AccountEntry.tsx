import { LogIn, UserRound } from 'lucide-react'
import { useAccount } from '@/account/accountContext'
import { PROFILE_TITLE, SIGN_IN_OR_CREATE, welcomeSessionText } from '@/account/accountText'
import HeaderButton from '@/components/layout/HeaderButton'
import { useLocalProfile } from '@/history/useLocalProfile'

// Header: "Profile", with or without an account (without one, the profile of this
// device; Sign in is offered there and on Welcome). Nothing while the session is being
// checked, so the page never switches under the player.
export function AccountHeaderButton() {
  const { state, openScreen } = useAccount()
  if (state.status === 'checking') return null
  return <HeaderButton icon={UserRound} label={PROFILE_TITLE} onClick={() => openScreen('profile')} />
}

// Welcome: one quiet line under the ways to play, with only the state of the session (the
// header holds the actions: no Profile or Accessibility here). Guests and unavailable
// accounts also get the way in: "Playing as a guest · Rixitos · Sign in or create an
// account".
export function WelcomeAccountLine() {
  const { state, openScreen } = useAccount()
  // The device's nickname (one source: the local profile), live after a change.
  const { nickname } = useLocalProfile()
  if (state.status === 'checking') return null
  if (state.status === 'authenticated') {
    const { account } = state
    const name = account.profile.displayName || account.email
    return (
      <p className="text-base text-muted-foreground">
        {welcomeSessionText({ status: 'authenticated', name, emailVerified: account.emailVerified })}
      </p>
    )
  }
  return (
    <p className="flex flex-wrap items-center justify-center gap-x-1 text-base">
      <span className="text-muted-foreground">{welcomeSessionText({ status: state.status, nickname })}</span>
      <span aria-hidden="true" className="text-muted-foreground">
        ·
      </span>
      <button
        type="button"
        aria-haspopup="dialog"
        onClick={() => openScreen('sign-in')}
        className="inline-flex min-h-11 items-center gap-2 rounded-md px-1 font-semibold text-primary underline underline-offset-4 hover:no-underline focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-ring"
      >
        <LogIn aria-hidden="true" className="size-5" />
        {SIGN_IN_OR_CREATE}
      </button>
    </p>
  )
}

// Changes of account said politely to screen readers ("You are signed in.").
export function AccountAnnouncer() {
  const { announcement } = useAccount()
  return (
    <p aria-live="polite" className="sr-only">
      {announcement}
    </p>
  )
}
