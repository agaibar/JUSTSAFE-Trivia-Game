import { useEffect, useMemo, useRef, useState, type FormEvent } from 'react'
import { LogOut, Trash2 } from 'lucide-react'
import { useAccount } from '@/account/accountContext'
import {
  BIRTH_YEAR_HINT,
  BIRTH_YEAR_LABEL,
  CANCEL,
  CHANGES_SAVED,
  COUNTRY_LABEL,
  COUNTRY_NOT_SET,
  DELETE_ACCOUNT,
  DELETE_ACCOUNT_CONFIRM,
  DELETE_ACCOUNT_EXPLANATION,
  DELETE_PASSWORD_LABEL,
  DISPLAY_NAME_HINT,
  DISPLAY_NAME_LABEL,
  DISPLAY_NAME_MAX,
  formErrors,
  LOADING_PROGRESS,
  parseBirthYear,
  PROFILE_TITLE,
  PROGRESS_UNAVAILABLE,
  RECENT_GAMES_TITLE,
  SAVE_CHANGES,
  SIGN_OUT,
  signedInAs,
  STATISTICS_TITLE,
} from '@/account/accountText'
import { countryOptions } from '@/account/countries'
import FormMessage from '@/components/account/FormMessage'
import ProfilePhoto from '@/components/account/ProfilePhoto'
import RecentGames from '@/components/account/RecentGames'
import StatisticsCards from '@/components/account/StatisticsCards'
import SignOutDialog from '@/components/account/SignOutDialog'
import TextField from '@/components/account/TextField'
import VerificationNotice from '@/components/account/VerificationNotice'
import ScreenDialog from '@/components/layout/ScreenDialog'
import { Button } from '@/components/ui/button'
import { getRecentGames, getStatistics } from '@/services/accountApi'
import type { Account, SavedGame, Statistics } from '@/types/account'

// The signed-in player's page: photo and profile, their progress (statistics and recent
// games), and the account actions (sign out, delete). Every profile field is optional.
// onSignedOut: after a confirmed sign-out the app returns to its start screen.
function ProfilePanel({ onSignedOut }: { onSignedOut: () => void }) {
  const { state, screen, openScreen } = useAccount()
  const account = state.status === 'authenticated' ? state.account : null
  const open = screen === 'profile' && account !== null

  // Signed out or deleted from here: nothing left to show.
  useEffect(() => {
    if (screen === 'profile' && !account) openScreen(null)
  }, [screen, account, openScreen])

  return (
    <ScreenDialog open={open} onOpenChange={(next) => !next && openScreen(null)} title={PROFILE_TITLE}>
      {account && <ProfileContent account={account} onSignedOut={onSignedOut} />}
    </ScreenDialog>
  )
}

function ProfileContent({ account, onSignedOut }: { account: Account; onSignedOut: () => void }) {
  const name = account.profile.displayName || account.email
  return (
    <div className="flex flex-col gap-10">
      <div className="flex flex-col gap-5">
        {!account.emailVerified && <VerificationNotice />}
        <ProfilePhoto name={name} />
        <p className="text-base text-muted-foreground">{signedInAs(account.email)}</p>
        <ProfileForm account={account} />
      </div>
      <Progress />
      <AccountActions onSignedOut={onSignedOut} />
    </div>
  )
}

function ProfileForm({ account }: { account: Account }) {
  const { updateProfile } = useAccount()
  const countries = useMemo(() => countryOptions(), [])
  const [displayName, setDisplayName] = useState(account.profile.displayName)
  const [country, setCountry] = useState(account.profile.country)
  const [birthYear, setBirthYear] = useState(account.profile.birthYear?.toString() ?? '')
  const [errors, setErrors] = useState<Record<string, string>>({})
  const [message, setMessage] = useState<{ tone: 'error' | 'success'; text: string } | null>(null)
  const [busy, setBusy] = useState(false)
  const formRef = useRef<HTMLFormElement>(null)

  const submit = async (event: FormEvent) => {
    event.preventDefault()
    setMessage(null)
    const year = parseBirthYear(birthYear)
    const found: Record<string, string> = {}
    if ('error' in year) found.birth_year = year.error
    if (displayName.trim().length > DISPLAY_NAME_MAX) found.display_name = `Up to ${DISPLAY_NAME_MAX} characters.`
    setErrors(found)
    if (Object.keys(found).length > 0 || 'error' in year) {
      requestAnimationFrame(() => formRef.current?.querySelector<HTMLElement>('[aria-invalid="true"]')?.focus())
      return
    }
    setBusy(true)
    try {
      const profile = await updateProfile({ displayName: displayName.trim(), country, birthYear: year.value })
      setDisplayName(profile.displayName)
      setMessage({ tone: 'success', text: CHANGES_SAVED })
    } catch (error) {
      const messages = formErrors(error, ['display_name', 'country', 'birth_year'])
      setErrors(messages.fields)
      if (messages.form) setMessage({ tone: 'error', text: messages.form })
    } finally {
      setBusy(false)
    }
  }

  return (
    <form ref={formRef} noValidate onSubmit={submit} className="flex max-w-md flex-col gap-5">
      <TextField
        label={DISPLAY_NAME_LABEL}
        hint={DISPLAY_NAME_HINT}
        autoComplete="nickname"
        value={displayName}
        onChange={setDisplayName}
        error={errors.display_name}
        maxLength={DISPLAY_NAME_MAX}
      />
      <CountrySelect value={country} onChange={setCountry} options={countries} error={errors.country} />
      <TextField
        label={BIRTH_YEAR_LABEL}
        hint={BIRTH_YEAR_HINT}
        inputMode="numeric"
        autoComplete="bday-year"
        value={birthYear}
        onChange={setBirthYear}
        error={errors.birth_year}
        maxLength={4}
        inputClassName="max-w-40"
      />
      <Button type="submit" size="touch" disabled={busy} className="self-start sm:min-w-48">
        {SAVE_CHANGES}
      </Button>
      {message && <FormMessage tone={message.tone}>{message.text}</FormMessage>}
    </form>
  )
}

type CountrySelectProps = {
  value: string
  onChange: (code: string) => void
  options: { code: string; name: string }[]
  error?: string
}

function CountrySelect({ value, onChange, options, error }: CountrySelectProps) {
  return (
    <div className="flex flex-col gap-1">
      <label htmlFor="profile-country" className="text-base font-semibold">
        {COUNTRY_LABEL}
      </label>
      <select
        id="profile-country"
        value={value}
        autoComplete="country"
        aria-invalid={error ? true : undefined}
        onChange={(e) => onChange(e.target.value)}
        className="min-h-12 w-full max-w-md rounded-xl border-2 border-input bg-card px-4 py-2 outline-none focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-ring"
      >
        <option value="">{COUNTRY_NOT_SET}</option>
        {options.map((c) => (
          <option key={c.code} value={c.code}>
            {c.name}
          </option>
        ))}
      </select>
      {error && <p className="text-base font-semibold text-destructive">{error}</p>}
    </div>
  )
}

// Statistics and recent games, fetched each time the profile opens.
function Progress() {
  const [data, setData] = useState<{ stats: Statistics; games: SavedGame[] } | 'loading' | 'unavailable'>('loading')

  useEffect(() => {
    let current = true
    Promise.all([getStatistics(), getRecentGames(5)])
      .then(([stats, games]) => current && setData({ stats, games }))
      .catch(() => current && setData('unavailable'))
    return () => {
      current = false
    }
  }, [])

  return (
    <>
      <section aria-labelledby="profile-statistics" className="flex flex-col gap-4">
        <h3 id="profile-statistics" className="text-xl font-bold">
          {STATISTICS_TITLE}
        </h3>
        {data === 'loading' ? (
          <p role="status" className="text-muted-foreground">
            {LOADING_PROGRESS}
          </p>
        ) : data === 'unavailable' ? (
          <p className="text-muted-foreground">{PROGRESS_UNAVAILABLE}</p>
        ) : (
          <StatisticsCards stats={data.stats} />
        )}
      </section>
      {typeof data === 'object' && (
        <section aria-labelledby="profile-recent" className="flex flex-col gap-4">
          <h3 id="profile-recent" className="text-xl font-bold">
            {RECENT_GAMES_TITLE}
          </h3>
          <RecentGames games={data.games} />
        </section>
      )}
    </>
  )
}

// Sign out, and delete the account (with an explanation and the password to confirm).
function AccountActions({ onSignedOut }: { onSignedOut: () => void }) {
  const { signOut, deleteAccount } = useAccount()
  // Signing out is confirmed first (SignOutDialog): nothing is deleted.
  const [confirmingSignOut, setConfirmingSignOut] = useState(false)
  const [confirming, setConfirming] = useState(false)
  const [password, setPassword] = useState('')
  const [error, setError] = useState<string>()
  const [busy, setBusy] = useState(false)
  const passwordRef = useRef<HTMLInputElement>(null)
  const deleteRef = useRef<HTMLButtonElement>(null)

  useEffect(() => {
    if (confirming) passwordRef.current?.focus()
  }, [confirming])

  const confirmDelete = async (event: FormEvent) => {
    event.preventDefault()
    if (!password) {
      setError('Enter your password.')
      return
    }
    setBusy(true)
    try {
      await deleteAccount(password)
    } catch (failure) {
      const messages = formErrors(failure, ['password'])
      setError(messages.fields.password ?? messages.form)
      setBusy(false)
    }
  }

  return (
    <section aria-labelledby="profile-account" className="flex flex-col gap-4 border-t border-border pt-6">
      <h3 id="profile-account" className="text-xl font-bold">
        Account
      </h3>
      <div className="flex flex-wrap gap-3">
        <Button variant="outline" size="touch" aria-haspopup="dialog" onClick={() => setConfirmingSignOut(true)}>
          <LogOut aria-hidden="true" />
          {SIGN_OUT}
        </Button>
        {!confirming && (
          <Button ref={deleteRef} variant="destructive" size="touch" onClick={() => setConfirming(true)}>
            <Trash2 aria-hidden="true" />
            {DELETE_ACCOUNT}
          </Button>
        )}
      </div>
      <SignOutDialog
        open={confirmingSignOut}
        onOpenChange={setConfirmingSignOut}
        onSignOut={async () => {
          setConfirmingSignOut(false)
          await signOut()
          onSignedOut()
        }}
      />
      {confirming && (
        <form
          noValidate
          onSubmit={confirmDelete}
          className="flex max-w-md flex-col gap-4 rounded-2xl border-2 border-destructive/50 bg-destructive/5 p-4"
        >
          <p className="font-semibold">{DELETE_ACCOUNT_EXPLANATION}</p>
          <TextField
            label={DELETE_PASSWORD_LABEL}
            type="password"
            autoComplete="current-password"
            value={password}
            onChange={setPassword}
            error={error}
            inputRef={passwordRef}
            maxLength={128}
          />
          <div className="flex flex-wrap gap-3">
            <Button type="submit" variant="destructive" size="touch" disabled={busy}>
              {DELETE_ACCOUNT_CONFIRM}
            </Button>
            <Button
              type="button"
              variant="outline"
              size="touch"
              onClick={() => {
                setConfirming(false)
                setPassword('')
                setError(undefined)
                requestAnimationFrame(() => deleteRef.current?.focus())
              }}
            >
              {CANCEL}
            </Button>
          </div>
        </form>
      )}
    </section>
  )
}

export default ProfilePanel
