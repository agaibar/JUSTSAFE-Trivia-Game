import { UserRound } from 'lucide-react'
import { useAccount } from '@/account/accountContext'
import { PROFILE_TITLE } from '@/account/accountText'
import HeaderButton from '@/components/layout/HeaderButton'

// Header: "Profile", with or without an account (without one, the profile of this
// device; Sign in is offered there and on Home's player panel). Nothing while the session is being
// checked, so the page never switches under the player.
export function AccountHeaderButton() {
  const { state, openScreen } = useAccount()
  if (state.status === 'checking') return null
  return <HeaderButton icon={UserRound} label={PROFILE_TITLE} onClick={() => openScreen('profile')} />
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
