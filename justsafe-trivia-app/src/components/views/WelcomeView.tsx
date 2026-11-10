import type { ReactNode } from 'react'
import { User, Users } from 'lucide-react'
import HomeWorld from '@/components/home/HomeWorld'
import { Button } from '@/components/ui/button'
import { useFocusOnMount } from '@/hooks/useFocusOnMount'
import { COMMON_TEXT, HOME_TEXT } from '@/app/appText'
import { EU_EMBLEM, EU_EMBLEM_ALT, FUNDING_LINE } from '@/legal/euFunding'

type WelcomeViewProps = {
  onSinglePlayer: () => void
  onMultiplayer: () => void
  // The same How to play and About as the menu.
  onOpenHowToPlay: () => void
  onOpenAbout: () => void
  // The account line ("Playing as a guest. Sign in or create an account"): secondary to
  // the ways to play, which never need an account.
  account?: ReactNode
}

const FOOTER_LINK =
  'inline-flex min-h-11 items-center rounded-md px-1 font-semibold underline underline-offset-4 hover:no-underline focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-ring'

// The start screen (V5.2): the name and purpose, how it works and the two ways to play
// beside the JUSTSAFE world (a game board with the die); the EU emblem, the funding line,
// How to play and About below. Phones: one column, the world first (decorative, so the
// reading order still starts with the title), without the steps.
function WelcomeView({ onSinglePlayer, onMultiplayer, onOpenHowToPlay, onOpenAbout, account }: WelcomeViewProps) {
  // Also lands keyboard and screen-reader users here after leaving a round.
  const headingRef = useFocusOnMount<HTMLHeadingElement>()

  return (
    <section aria-labelledby="welcome-title" className="mx-auto flex w-full max-w-7xl flex-1 flex-col gap-6">
      <div className="grid flex-1 items-center gap-4 lg:grid-cols-[minmax(0,0.85fr)_minmax(0,1.15fr)] lg:gap-8">
        <div className="flex flex-col items-start gap-5">
          <p className="eyebrow text-ochre-foreground">{HOME_TEXT.eyebrow}</p>
          <h1
            id="welcome-title"
            ref={headingRef}
            tabIndex={-1}
            className="display-title text-5xl outline-none sm:text-6xl lg:text-7xl 2xl:text-8xl"
          >
            <span className="block">{HOME_TEXT.titleFirst}</span> <span className="block">{HOME_TEXT.titleSecond}</span>
          </h1>
          <p className="max-w-md text-muted-foreground lg:text-xl">
            {HOME_TEXT.intro}
          </p>

          {/* Phones: the steps repeat the line above, so they give way to the two ways to
              play, which stay on the first screen (as in the V5.2 mobile reference). */}
          <ol aria-label={HOME_TEXT.stepsLabel} className="hidden flex-col gap-2.5 sm:flex">
            {HOME_TEXT.steps.map((step, index) => (
              <li key={step} className="flex items-center gap-3 font-bold lg:text-lg">
                <span
                  aria-hidden="true"
                  className="grid size-8 shrink-0 place-items-center rounded-full bg-primary text-base font-bold text-primary-foreground"
                >
                  {index + 1}
                </span>
                {step}
              </li>
            ))}
          </ol>

          <div className="flex w-full flex-col items-start gap-3">
            {/* The two ways to play. */}
            <div className="flex w-full flex-col gap-3 sm:w-auto sm:flex-row">
              <Button size="touch" className="w-full gap-2 sm:w-auto sm:min-w-52" onClick={onSinglePlayer}>
                <User aria-hidden="true" className="size-5" />
                {HOME_TEXT.singlePlayer}
              </Button>
              <Button size="touch" variant="outline" className="w-full gap-2 sm:w-auto sm:min-w-52" onClick={onMultiplayer}>
                <Users aria-hidden="true" className="size-5" />
                {HOME_TEXT.multiplayer}
              </Button>
            </div>
            {/* The state of the session only (D-NAV-12): the header already holds
                Accessibility and Sign in / Profile. */}
            {account}
          </div>
        </div>

        <div className="order-first mx-auto w-full max-w-md sm:max-w-lg lg:order-none lg:max-w-none">
          <HomeWorld />
        </div>
      </div>

      <footer className="flex flex-wrap items-center gap-x-6 gap-y-3">
        {/* The official emblem, unmodified (GA Art. 17.2): on white, as supplied. */}
        <img src={EU_EMBLEM} alt={EU_EMBLEM_ALT} className="h-10 w-auto bg-white sm:h-12" />
        <p className="max-w-xs text-sm text-muted-foreground">{FUNDING_LINE}</p>
        <div className="flex gap-4">
          <button type="button" aria-haspopup="dialog" className={FOOTER_LINK} onClick={onOpenHowToPlay}>
            {COMMON_TEXT.howToPlay}
          </button>
          <button type="button" aria-haspopup="dialog" className={FOOTER_LINK} onClick={onOpenAbout}>
            {COMMON_TEXT.about}
          </button>
        </div>
      </footer>
    </section>
  )
}

export default WelcomeView
