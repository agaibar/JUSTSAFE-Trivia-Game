import { useState, type FormEvent, type ReactNode } from 'react'
import { LogIn, UserPlus } from 'lucide-react'
import { useAccount } from '@/account/accountContext'
import { CREATE_ACCOUNT_BUTTON, SIGN_IN_BUTTON } from '@/account/accountText'
import FormMessage from '@/components/account/FormMessage'
import StatisticsCards from '@/components/account/StatisticsCards'
import TextField from '@/components/account/TextField'
import { PROFILE_AREA, PROFILE_GRID } from '@/components/account/profileLayout'
import { NAME_MAX_LENGTH } from '@/components/quiz/playerNames'
import { Button } from '@/components/ui/button'
import {
  ACCOUNT_OFFER,
  ACCOUNT_SECTION_TITLE,
  DEVICE_STATISTICS_TITLE,
  LOCAL_PROFILE_INTRO,
  NICKNAME_HINT,
  NICKNAME_LABEL,
  NICKNAME_SAVED,
  SAVE_NICKNAME,
} from '@/history/historyText'
import { localProfile } from '@/history/localProfile'
import { useLocalProfile } from '@/history/useLocalProfile'

// The profile without an account: a nickname, the progress on this device, its recent
// games (`recent`, the same section as with an account), and the way to an account
// (optional). Everything is kept on this device only.
function LocalProfileContent({ recent }: { recent: ReactNode }) {
  const { statistics } = useLocalProfile()
  const { openScreen } = useAccount()
  return (
    // Large screens: the same areas as with an account (profileLayout).
    <div className={PROFILE_GRID}>
      <div className={`flex flex-col gap-5 lg:gap-4 ${PROFILE_AREA.identity}`}>
        <p className="text-base text-muted-foreground">
          {LOCAL_PROFILE_INTRO}.
        </p>
        <NicknameForm />
      </div>
      <section aria-labelledby="profile-device-statistics" className={`flex flex-col gap-4 lg:gap-3 ${PROFILE_AREA.statistics}`}>
        <h3 id="profile-device-statistics" className="text-xl font-bold">
          {DEVICE_STATISTICS_TITLE}
        </h3>
        <StatisticsCards stats={statistics} />
      </section>
      <div className={PROFILE_AREA.recent}>{recent}</div>
      <section
        aria-labelledby="profile-device-account"
        className={`flex flex-col gap-4 border-t border-border pt-6 lg:gap-3 lg:pt-4 ${PROFILE_AREA.account}`}
      >
        <h3 id="profile-device-account" className="text-xl font-bold">
          {ACCOUNT_SECTION_TITLE}
        </h3>
        <p className="text-base text-muted-foreground">{ACCOUNT_OFFER}</p>
        {/* Both ways in, each opening its own form (2026-12-09): a guest never needs the
            Welcome screen to sign in or to create an account. Signed in, the dialog closes
            and the app is the account's; this device's guest games stay the guest's. */}
        <div className="flex flex-wrap gap-3">
          <Button
            variant="outline"
            size="touch"
            aria-haspopup="dialog"
            // Long labels wrap (Extra large text on phones) instead of overflowing.
            className="h-auto min-h-14 py-3 text-left whitespace-normal lg:px-4"
            onClick={() => openScreen('sign-in')}
          >
            <LogIn aria-hidden="true" />
            {SIGN_IN_BUTTON}
          </Button>
          <Button
            variant="outline"
            size="touch"
            aria-haspopup="dialog"
            className="h-auto min-h-14 py-3 text-left whitespace-normal lg:px-4"
            onClick={() => openScreen('create-account')}
          >
            <UserPlus aria-hidden="true" />
            {CREATE_ACCOUNT_BUTTON}
          </Button>
        </div>
      </section>
    </div>
  )
}

function NicknameForm() {
  const { nickname } = useLocalProfile()
  const [value, setValue] = useState(nickname)
  const [saved, setSaved] = useState(false)

  const submit = (event: FormEvent) => {
    event.preventDefault()
    localProfile.setNickname(value)
    setValue(value.trim())
    setSaved(true)
  }

  return (
    <form noValidate onSubmit={submit} className="flex max-w-md flex-col gap-5 lg:gap-4">
      <TextField
        label={NICKNAME_LABEL}
        hint={NICKNAME_HINT}
        autoComplete="nickname"
        value={value}
        onChange={(next) => {
          setValue(next)
          setSaved(false)
        }}
        maxLength={NAME_MAX_LENGTH}
      />
      <Button type="submit" size="touch" className="self-start sm:min-w-48">
        {SAVE_NICKNAME}
      </Button>
      {saved && <FormMessage tone="success">{NICKNAME_SAVED}</FormMessage>}
    </form>
  )
}

export default LocalProfileContent
