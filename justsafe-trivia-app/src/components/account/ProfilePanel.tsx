import { useEffect, useMemo, useRef, useState, type FormEvent, type ReactNode } from 'react'
import { LogOut, Trash2 } from 'lucide-react'
import { useAccount } from '@/account/accountContext'
import {
  ACCOUNT_SECTION_TITLE,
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
  PASSWORD_REQUIRED,
  PROFILE_TITLE,
  PROGRESS_UNAVAILABLE,
  SAVE_CHANGES,
  SIGN_OUT,
  signedInAs,
  STATISTICS_TITLE,
  upToCharacters,
} from '@/account/accountText'
import { countryOptions } from '@/account/countries'
import { EXTRA_PROFILE_FIELDS } from '@/account/profileFields'
import { useAccountStatistics } from '@/account/useAccountStatistics'
import FormMessage from '@/components/account/FormMessage'
import ProfileAvatar from '@/components/account/ProfileAvatar'
import ProfilePhoto from '@/components/account/ProfilePhoto'
import StatisticsCards from '@/components/account/StatisticsCards'
import SignOutDialog from '@/components/account/SignOutDialog'
import TextField from '@/components/account/TextField'
import VerificationNotice from '@/components/account/VerificationNotice'
import ScreenDialog from '@/components/layout/ScreenDialog'
import { PROFILE_AREA, PROFILE_GRID } from '@/components/account/profileLayout'
import GameRecordReview from '@/components/profile/GameRecordReview'
import LocalProfileContent from '@/components/profile/LocalProfile'
import { AllRecentGames, RecentGames, type OpenGame } from '@/components/profile/RecentGames'
import { Button } from '@/components/ui/button'
import { BACK_TO_PROFILE, BACK_TO_LAST_GAMES, LAST_GAMES_TITLE } from '@/history/historyText'
import { useLocalProfile } from '@/history/useLocalProfile'
import type { Account } from '@/types/account'
import type { GameRecord } from '@/types/gameRecord'

// The player's page. Signed in: name (photo, country and birth year only when
// EXTRA_PROFILE_FIELDS is on — data minimisation), the account's statistics, and the
// account actions (sign out, delete). Every profile field is optional. Without an
// account: the profile of this device (LocalProfile). Both have the same Recent game
// section (the games kept on this device, with their questions and answers).
// onSignedOut: after a confirmed sign-out the app returns to its start screen.
// openTo: open straight on one game's questions and answers ({ game }: Home's last game)
// or on the last games ('recent': Home's Last 10 games); onClosed: the Profile was closed
// (the caller forgets openTo).
export type ProfileOpenTo = { game: string } | 'recent' | null
type ProfilePanelProps = { onSignedOut: () => void; openTo?: ProfileOpenTo; onClosed?: () => void }

function ProfilePanel({ onSignedOut, openTo = null, onClosed }: ProfilePanelProps) {
  const { state, screen, openScreen } = useAccount()
  const account = state.status === 'authenticated' ? state.account : null
  const open = screen === 'profile' && state.status !== 'checking'

  // Signed out or deleted from here: the page that was open is gone.
  const wasSignedIn = useRef(account !== null)
  useEffect(() => {
    if (screen === 'profile' && wasSignedIn.current && !account) openScreen(null)
    wasSignedIn.current = account !== null
  }, [screen, account, openScreen])

  // The page shown has its own title and Back (Last 10 games, 2026-11-23): set by the body.
  const [page, setPage] = useState<ProfilePage | null>(null)
  const close = () => {
    openScreen(null)
    onClosed?.()
  }

  return (
    <ScreenDialog
      open={open}
      onOpenChange={(next) => !next && close()}
      title={page?.title ?? PROFILE_TITLE}
      // Back (and Escape) return to the Profile's page when Last 10 games was opened from
      // it; opened from Home, they close the panel: back to Home.
      onBack={page?.back ?? undefined}
      // Last 10 games opens at its top; Back finds the Profile where it was.
      scrollKey={page ? 'last-games' : 'profile'}
      size="wide"
      // Last 10 games on a short window (a laptop's, 2026-11-24): a little less air above
      // and below its list, so its last row is seen whole; the text keeps its size.
      headerClassName={page ? 'h-short:lg:min-h-14' : undefined}
      bodyClassName={page ? 'h-short:lg:py-2' : undefined}
    >
      <ProfileBody account={account} onSignedOut={onSignedOut} openTo={openTo} onPage={setPage} />
    </ScreenDialog>
  )
}

// The page, then in its place the list of all recent games, then one game's questions
// and answers. Each level stays mounted (hidden) under the next one, so going back finds
// it as it was, with focus on the button that opened the next level.
// A level opened straight from Home (no opener inside the Profile) has no back button of
// its own: the panel's one Back returns to Home, the previous screen.
// A page of the panel with its own title in the top bar, and where its Back goes (null:
// it closes the panel).
type ProfilePage = { title: string; back: (() => void) | null }
type ProfileBodyProps = {
  account: Account | null
  onSignedOut: () => void
  openTo: ProfileOpenTo
  onPage: (page: ProfilePage | null) => void
}

function ProfileBody({ account, onSignedOut, openTo, onPage }: ProfileBodyProps) {
  const { games } = useLocalProfile()
  // The list of the last games, and the button that opened it (none when the Profile
  // opened on it from Home: going back then shows the Profile's page).
  const [all, setAll] = useState<{ opener: HTMLButtonElement | null } | null>(
    openTo === 'recent' ? { opener: null } : null,
  )
  // Opened on a game from Home: its review first (no opener here either).
  const [reviewing, setReviewing] = useState<{ game: GameRecord; opener: HTMLButtonElement | null } | null>(() => {
    const game = openTo && openTo !== 'recent' ? games.find((g) => g.id === openTo.game) : undefined
    return game ? { game, opener: null } : null
  })
  const openGame: OpenGame = (game, opener) => setReviewing({ game, opener })
  // Going back: the opener gets focus once the level it is on is shown again (after the
  // update is committed: a hidden button cannot take focus).
  const returnFocus = useRef<HTMLButtonElement | null>(null)
  const backTo = (opener: HTMLButtonElement | null) => {
    returnFocus.current = opener
  }
  useEffect(() => {
    returnFocus.current?.focus()
    returnFocus.current = null
  }, [all, reviewing])

  // Last 10 games is a page of its own (2026-11-23): its title and its one Back in the
  // panel's top bar, back to where it was opened from (the Profile's page, or Home).
  // A game's questions and answers keep their own back button, under the panel's.
  useEffect(() => {
    if (!all || reviewing) {
      onPage(null)
      return
    }
    const { opener } = all
    onPage({
      title: LAST_GAMES_TITLE,
      back: opener
        ? () => {
            setAll(null)
            backTo(opener)
          }
        : null,
    })
  }, [all, reviewing, onPage])
  // The panel closes: its next opening starts on the Profile's title.
  useEffect(() => () => onPage(null), [onPage])

  const recent = (
    <RecentGames games={games} onOpenGame={openGame} onViewAll={(opener) => setAll({ opener })} />
  )
  return (
    <>
      <div hidden={all !== null || reviewing !== null}>
        {account ? (
          <ProfileContent account={account} onSignedOut={onSignedOut} recent={recent} />
        ) : (
          <LocalProfileContent recent={recent} />
        )}
      </div>
      {all && (
        <div hidden={reviewing !== null}>
          <AllRecentGames games={games} onOpenGame={openGame} />
        </div>
      )}
      {reviewing && (
        <GameRecordReview
          record={reviewing.game}
          // Opened straight from Home (no opener): no back button of its own (the panel's
          // Back goes home). Otherwise back to the level it was opened from: the last
          // games, or the Profile's page.
          backLabel={all ? BACK_TO_LAST_GAMES : BACK_TO_PROFILE}
          onBack={
            reviewing.opener
              ? () => {
                  setReviewing(null)
                  backTo(reviewing.opener)
                }
              : undefined
          }
        />
      )}
    </>
  )
}

type ProfileContentProps = { account: Account; onSignedOut: () => void; recent: ReactNode }

function ProfileContent({ account, onSignedOut, recent }: ProfileContentProps) {
  const name = account.profile.displayName || account.email
  return (
    <div className={PROFILE_GRID}>
      <div className={`flex flex-col gap-5 lg:gap-4 ${PROFILE_AREA.identity}`}>
        {!account.emailVerified && <VerificationNotice />}
        {/* Desktop (2026-11-26): "Signed in as …" beside the avatar, not a line of its own. */}
        <div className="contents lg:flex lg:items-center lg:gap-4">
          {EXTRA_PROFILE_FIELDS ? (
            <ProfilePhoto name={name} />
          ) : (
            <ProfileAvatar name={name} className="size-20 shrink-0 text-3xl sm:size-24 sm:text-4xl" />
          )}
          <p className="text-base text-muted-foreground lg:min-w-0 lg:[overflow-wrap:anywhere]">{signedInAs(account.email)}</p>
        </div>
        <ProfileForm account={account} />
      </div>
      <div className={PROFILE_AREA.statistics}>
        <Statistics />
      </div>
      <div className={PROFILE_AREA.recent}>{recent}</div>
      <div className={PROFILE_AREA.account}>
        <AccountActions onSignedOut={onSignedOut} />
      </div>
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
    if (displayName.trim().length > DISPLAY_NAME_MAX) found.display_name = upToCharacters(DISPLAY_NAME_MAX)
    setErrors(found)
    if (Object.keys(found).length > 0 || 'error' in year) {
      requestAnimationFrame(() => formRef.current?.querySelector<HTMLElement>('[aria-invalid="true"]')?.focus())
      return
    }
    setBusy(true)
    try {
      // Only the fields shown are sent (the profile is updated field by field).
      const profile = await updateProfile(
        EXTRA_PROFILE_FIELDS
          ? { displayName: displayName.trim(), country, birthYear: year.value }
          : { displayName: displayName.trim() },
      )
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
    <form ref={formRef} noValidate onSubmit={submit} className="flex max-w-md flex-col gap-5 lg:gap-4">
      <TextField
        label={DISPLAY_NAME_LABEL}
        hint={DISPLAY_NAME_HINT}
        autoComplete="nickname"
        value={displayName}
        onChange={setDisplayName}
        error={errors.display_name}
        maxLength={DISPLAY_NAME_MAX}
      />
      {EXTRA_PROFILE_FIELDS && (
        <CountrySelect value={country} onChange={setCountry} options={countries} error={errors.country} />
      )}
      {EXTRA_PROFILE_FIELDS && (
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
      )}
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

// The account's statistics, fetched each time the profile opens. (Its recent games are
// the device's: the Recent game section.)
function Statistics() {
  const stats = useAccountStatistics()

  return (
    <section aria-labelledby="profile-statistics" className="flex flex-col gap-4 lg:gap-3">
      <h3 id="profile-statistics" className="text-xl font-bold">
        {STATISTICS_TITLE}
      </h3>
      {stats.status === 'loading' ? (
        <p role="status" className="text-muted-foreground">
          {LOADING_PROGRESS}
        </p>
      ) : stats.status === 'unavailable' ? (
        <p className="text-muted-foreground">{PROGRESS_UNAVAILABLE}</p>
      ) : (
        <StatisticsCards stats={stats.statistics} />
      )}
    </section>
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
      setError(PASSWORD_REQUIRED)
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
    <section aria-labelledby="profile-account" className="flex flex-col gap-4 border-t border-border pt-6 lg:gap-3 lg:pt-4">
      <h3 id="profile-account" className="text-xl font-bold">
        {ACCOUNT_SECTION_TITLE}
      </h3>
      {/* Desktop (2026-11-26): Sign out and Delete account on one row. */}
      <div className="flex flex-wrap gap-3">
        <Button variant="outline" size="touch" className="lg:px-4" aria-haspopup="dialog" onClick={() => setConfirmingSignOut(true)}>
          <LogOut aria-hidden="true" />
          {SIGN_OUT}
        </Button>
        {!confirming && (
          <Button ref={deleteRef} variant="destructive" size="touch" className="lg:px-4" onClick={() => setConfirming(true)}>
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
