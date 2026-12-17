import { useEffect, useId, useState, type ReactNode } from 'react'
import { ArrowRight, CircleHelp, Info, LogIn, UserPlus, UserRound, type LucideIcon } from 'lucide-react'
import { useAccessibility } from '@/accessibility/accessibilityContext'
import { useAccount } from '@/account/accountContext'
import {
  CONTINUE_AS_GUEST,
  CREATE_ACCOUNT_BUTTON,
  ENTRY_CREATE_HINT,
  ENTRY_GUEST_HINT,
  ENTRY_INTRO,
  ENTRY_SIGN_IN_HINT,
  ENTRY_TITLE,
  SIGN_IN_BUTTON,
} from '@/account/accountText'
import justsafeLogo from '@/assets/brand/justsafe-logo.png'
import AccessibilityPanel from '@/components/accessibility/AccessibilityPanel'
import AccessibilitySymbol from '@/components/accessibility/AccessibilitySymbol'
import GuestConfirmDialog from '@/components/account/GuestConfirmDialog'
import { CATEGORY_COLORS, FALLBACK_CATEGORY_COLORS } from '@/components/game/categoryColors'
import { CATEGORY_ICONS, FALLBACK_CATEGORY_ICON } from '@/components/game/categoryIcons'
import CategoryWorld from '@/components/layout/CategoryWorld'
import HeaderButton from '@/components/layout/HeaderButton'
import { loadDie3D } from '@/components/trivia/die3d/loadDie3D'
import { reducedMotion } from '@/components/trivia/motion'
import categories from '@/content/categories.json'
import { useFocusOnMount } from '@/hooks/useFocusOnMount'
import { cn } from '@/lib/utils'
import type { CategoryId } from '@/types/question'
import './welcomeEntry.css'
import { COMMON_TEXT, HOME_TEXT } from '@/app/appText'
import FundingLineShort from '@/components/layout/FundingLineShort'
import { EU_EMBLEM, EU_EMBLEM_ALT, FUNDING_LINE } from '@/legal/euFunding'

// The same funding statement as Home (GA Art. 17: the emblem and the grant on the entry):
// src/legal/euFunding.
// The way out to Home, as the Welcome fades.
const LEAVE_MS = 260

type WelcomeEntryScreenProps = {
  onOpenHowToPlay: () => void
  onOpenAbout: () => void
  onOpenPrivacy: () => void
  // The dialogs it can open (How to play, About, Sign in / Create account), from App.
  children: ReactNode
}

// The first access, before Home, when nobody is signed in (AccountProvider decides when):
// the entrance to the game, never an obligation. Three ways in, "Continue as a guest"
// first (playing never needs an account: the device's local profile, as always). Sign in
// and Create account open the existing forms over this screen (SignInPanel); their Back
// returns here, and signing in or creating the account goes on to Home by itself.
//
// Its own frame: the logo (not a link: there is nowhere to go back to), How to play,
// About and Accessibility; no Back, no Menu. The common JUSTSAFE world behind it and the
// four categories over the title are decoration (the text says it all).
function WelcomeEntryScreen({ onOpenHowToPlay, onOpenAbout, onOpenPrivacy, children }: WelcomeEntryScreenProps) {
  const { openScreen, leaveEntry } = useAccount()
  const { setPanelOpen } = useAccessibility()
  const titleRef = useFocusOnMount<HTMLHeadingElement>()
  // "Continue as a guest" is confirmed first (GuestConfirmDialog), then the screen fades.
  const [confirmingGuest, setConfirmingGuest] = useState(false)
  const [leaving, setLeaving] = useState(false)
  // Home's die (3D) loads meanwhile, so it is there as soon as Home appears.
  useEffect(() => {
    void loadDie3D().catch(() => {})
  }, [])
  useEffect(() => {
    if (!leaving) return
    const timer = setTimeout(leaveEntry, reducedMotion() ? 0 : LEAVE_MS)
    return () => clearTimeout(timer)
  }, [leaving, leaveEntry])

  return (
    <div
      className={cn('welcome-entry isolate flex min-h-svh flex-col bg-background text-foreground', leaving && 'welcome-entry-leaving')}
      // Experiment (Prisma Inmersivo): the common map's ambient light, as in AppShell.
      data-ambient="map"
    >
      <CategoryWorld scene="common" />
      {/* Phones and tablets (mobile review, 2026-11-25): the logo and the three buttons on one
          line where they fit; where they do not (their labels never shrink), the logo and
          then the buttons, each centred, with less air. */}
      <header className="border-b border-border bg-card max-lg:@container">
        <div className="mx-auto flex min-h-16 w-full max-w-screen-2xl flex-wrap items-center justify-between gap-2 px-3 py-2 max-lg:@max-[28rem]:justify-center max-lg:@max-[28rem]:gap-y-0.5 max-lg:@max-[28rem]:py-1.5 min-[360px]:px-4 sm:gap-x-3 sm:px-6 lg:px-8">
          <img src={justsafeLogo} alt={HOME_TEXT.logoAlt} className="h-10 w-auto max-w-none shrink-0 max-lg:@max-[28rem]:h-9 sm:h-12" />
          <nav aria-label={HOME_TEXT.informationLabel} className="ml-auto flex items-center gap-2 max-lg:@max-[28rem]:mx-auto max-lg:@max-[22rem]:gap-1 max-lg:@max-[22rem]:*:px-1.5">
            <HeaderButton icon={CircleHelp} label={COMMON_TEXT.howToPlay} onClick={onOpenHowToPlay} />
            <HeaderButton icon={Info} label={COMMON_TEXT.about} onClick={onOpenAbout} />
            <HeaderButton icon={AccessibilitySymbol} label={COMMON_TEXT.accessibility} onClick={() => setPanelOpen(true)} />
          </nav>
        </div>
      </header>

      {/* From 640px wide the vertical air (and the title and emblem, a little) follow the
          window's height — as designed from 800px high, the least about 600px high — so
          the whole entrance, the three ways in and the funding line, fits a laptop's
          browser window without scrolling. Phones keep their spacing (and scroll when they
          must); so does a window lower than about 575px. */}
      {/* Phones (mobile review, 2026-11-24): less air, no decoration, the three ways in as
          rows, so the whole entrance is seen at once. */}
      <main className="flex flex-1 items-center justify-center px-4 py-8 max-sm:px-3 max-sm:py-2 sm:px-6 sm:py-[clamp(0.5rem,18svh_-_6rem,3rem)]">
        <section
          aria-labelledby="welcome-entry-title"
          className="welcome-entry-card w-full max-w-5xl rounded-[2rem] border-2 border-ink bg-card px-5 py-8 text-center shadow-ink max-sm:rounded-3xl max-sm:px-3 max-sm:py-3.5 sm:px-10 sm:py-[clamp(1rem,14svh_-_4rem,3rem)] lg:px-14"
        >
          <ul aria-hidden="true" className="mb-5 flex justify-center gap-2.5 max-sm:hidden sm:mb-[clamp(0.75rem,6svh_-_1.5rem,1.5rem)]">
            {categories.map(({ id }, i) => {
              const Icon = CATEGORY_ICONS[id as CategoryId] ?? FALLBACK_CATEGORY_ICON
              return (
                <li
                  key={id}
                  style={{ animationDelay: `${120 + i * 70}ms` }}
                  className={cn(
                    'welcome-entry-disc grid size-11 place-items-center rounded-full border-2 border-ink text-white sm:size-12',
                    (CATEGORY_COLORS[id as CategoryId] ?? FALLBACK_CATEGORY_COLORS).band,
                  )}
                >
                  <Icon className="size-5 sm:size-6" />
                </li>
              )
            })}
          </ul>
          <p className="eyebrow text-ochre-foreground max-sm:sr-only">{HOME_TEXT.eyebrow}</p>
          <h1
            id="welcome-entry-title"
            ref={titleRef}
            tabIndex={-1}
            className="display-title mt-2 text-4xl outline-none max-sm:mt-0 max-sm:text-[2rem] sm:text-5xl lg:text-[clamp(3rem,6svh_+_0.75rem,3.75rem)]"
          >
            {ENTRY_TITLE}
          </h1>
          <p className="mx-auto mt-4 max-w-xl text-lg text-muted-foreground max-sm:mt-2 max-sm:text-base sm:text-xl">{ENTRY_INTRO}</p>

          <ul className="mt-8 grid gap-4 text-left max-sm:mt-4 max-sm:gap-2 sm:mt-[clamp(1.25rem,10svh_-_2.5rem,2.5rem)] md:grid-cols-3 md:gap-5">
            <EntryOption
              icon={UserRound}
              label={CONTINUE_AS_GUEST}
              hint={ENTRY_GUEST_HINT}
              primary
              order={0}
              onClick={() => setConfirmingGuest(true)}
              dialog
            />
            <EntryOption
              icon={LogIn}
              label={SIGN_IN_BUTTON}
              hint={ENTRY_SIGN_IN_HINT}
              order={1}
              onClick={() => openScreen('sign-in')}
              dialog
            />
            <EntryOption
              icon={UserPlus}
              label={CREATE_ACCOUNT_BUTTON}
              hint={ENTRY_CREATE_HINT}
              order={2}
              onClick={() => openScreen('create-account')}
              dialog
            />
          </ul>
        </section>
      </main>

      {/* On its own small light surface, so the line reads clearly over the world. */}
      {/* Phones and tablets (2026-11-25): Privacy on its own, centred between the card and the
          funding block; the block clean and compact — the emblem on the left at its legible
          height (never squeezed), the grant at its shortest centred in the space to its right. */}
      <footer className="flex justify-center px-4 pb-6 max-lg:flex-col max-lg:items-center max-lg:gap-1 max-sm:px-3 max-sm:pb-1.5 sm:pb-[clamp(0.5rem,8svh_-_2.5rem,1.5rem)]">
        <button
          type="button"
          aria-haspopup="dialog"
          onClick={onOpenPrivacy}
          className="inline-flex min-h-11 items-center rounded-md px-1 text-sm font-semibold underline underline-offset-4 hover:no-underline focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-ring max-lg:min-h-10 lg:hidden"
        >
          {HOME_TEXT.privacy}
        </button>
        <div className="flex flex-wrap items-center justify-center gap-x-4 gap-y-2 rounded-xl border border-border bg-card px-4 py-2.5 shadow-sm max-lg:grid max-lg:w-full max-lg:max-w-xs max-lg:grid-cols-[auto_minmax(0,1fr)] max-lg:items-center max-lg:gap-x-3 max-lg:px-3 max-lg:py-1.5 max-sm:gap-x-2.5 max-sm:px-2 max-sm:py-1">
          <img src={EU_EMBLEM} alt={EU_EMBLEM_ALT} className="h-10 w-auto bg-white max-lg:max-w-none sm:h-[clamp(2.5rem,4svh_+_1rem,3rem)]" />
          <p className="max-w-xs text-sm font-medium text-foreground max-lg:hidden">{FUNDING_LINE}</p>
          <FundingLineShort className="text-center font-medium text-foreground" />
          {/* The Privacy Notice (in the app, like How to play and About), before choosing how
              to start. From 1024px beside the funding line. */}
          <button
            type="button"
            aria-haspopup="dialog"
            onClick={onOpenPrivacy}
            className="inline-flex min-h-11 items-center rounded-md px-1 text-sm font-semibold underline underline-offset-4 hover:no-underline focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-ring max-lg:hidden"
          >
            {HOME_TEXT.privacy}
          </button>
        </div>
      </footer>

      <GuestConfirmDialog
        open={confirmingGuest}
        onOpenChange={setConfirmingGuest}
        onContinue={() => {
          setConfirmingGuest(false)
          setLeaving(true)
        }}
      />

      <AccessibilityPanel />
      {children}
    </div>
  )
}

type EntryOptionProps = {
  icon: LucideIcon
  label: string
  hint: string
  onClick: () => void
  primary?: boolean
  // Opens a dialog (Sign in, Create account).
  dialog?: boolean
  // Its place in the row, for the arrival one after another.
  order: number
}

// One way in: a large card-like button. Its name is the title; the line under it is read
// as its description.
function EntryOption({ icon: Icon, label, hint, onClick, primary, dialog, order }: EntryOptionProps) {
  const id = useId()
  return (
    <li className="welcome-entry-option" style={{ animationDelay: `${260 + order * 90}ms` }}>
      <button
        type="button"
        aria-labelledby={`${id}-label`}
        aria-describedby={`${id}-hint`}
        aria-haspopup={dialog ? 'dialog' : undefined}
        onClick={onClick}
        className={cn(
          'group flex h-full min-h-36 w-full flex-col gap-3 rounded-2xl border-2 border-ink p-5 text-left',
          // Phones: a row — the icon, the name over its line, the arrow.
          'max-sm:grid max-sm:min-h-0 max-sm:grid-cols-[auto_minmax(0,1fr)_auto] max-sm:items-center max-sm:gap-x-2.5 max-sm:gap-y-0 max-sm:p-3',
          'transition-[transform,box-shadow,background-color] focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-ring motion-safe:hover:-translate-y-0.5 sm:p-[clamp(1rem,4svh_-_0.5rem,1.5rem)]',
          primary
            ? 'bg-primary text-primary-foreground shadow-ink-sm hover:bg-primary/90'
            : 'bg-card text-foreground hover:bg-muted',
        )}
      >
        <span className="flex items-center justify-between gap-3 max-sm:contents">
          <span
            aria-hidden="true"
            className={cn(
              'grid size-12 shrink-0 place-items-center rounded-full border-2 max-sm:row-span-2 max-sm:size-11',
              primary ? 'border-reward bg-reward text-ink' : 'border-ink bg-ochre-surface text-ink',
            )}
          >
            <Icon className="size-6" />
          </span>
          <ArrowRight
            aria-hidden="true"
            className="size-6 shrink-0 opacity-70 transition-transform max-sm:col-start-3 max-sm:row-span-2 max-sm:row-start-1 motion-safe:group-hover:translate-x-1"
          />
        </span>
        <span id={`${id}-label`} className="text-xl font-bold max-sm:col-start-2 max-sm:row-start-1 max-sm:text-lg max-sm:leading-snug">
          {label}
        </span>
        <span id={`${id}-hint`} className={cn('text-base max-sm:col-start-2 max-sm:text-sm max-sm:leading-snug', primary ? 'text-primary-foreground/85' : 'text-muted-foreground')}>
          {hint}
        </span>
      </button>
    </li>
  )
}

export default WelcomeEntryScreen
