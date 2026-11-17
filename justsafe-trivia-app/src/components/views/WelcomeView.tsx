import { useEffect, type ReactNode } from 'react'
import { User, Users } from 'lucide-react'
import HomeWorld from '@/components/home/HomeWorld'
import { loadDie3D } from '@/components/trivia/die3d/loadDie3D'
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
  // The player panel (who is playing, figures, last games, Profile): secondary to the
  // ways to play, which never need an account.
  account?: ReactNode
}

const FOOTER_LINK =
  'inline-flex min-h-11 items-center rounded-md px-1 font-semibold underline underline-offset-4 hover:no-underline focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-ring'

// The start screen (V5.2), with the player panel (2026-11-17). The JUSTSAFE world (a game
// board with the die) stays the main visual; the rest is arranged around it so the
// essentials fit the first screen:
// - large screens: the title, the two ways to play and the player panel beside the world
//   (the world is only capped by the screen height, so it never pushes the page down);
// - phones and tablets: the world on top, the title on one line, the two ways to play side
//   by side, then the panel (in two columns when it is wide enough). (The world comes
//   first visually only: the reading order starts with the title.)
// The steps repeat How to play: shown only where the screen is tall enough.
function WelcomeView({ onSinglePlayer, onMultiplayer, onOpenHowToPlay, onOpenAbout, account }: WelcomeViewProps) {
  // Also lands keyboard and screen-reader users here after leaving a round.
  const headingRef = useFocusOnMount<HTMLHeadingElement>()

  // The 3D die (three.js) is fetched when the browser is idle, so the first roll never
  // waits for it (the Welcome screen does this too, but only once per visit; and with
  // high contrast the Home world, with its die, is not shown). Cached: loaded once.
  useEffect(() => {
    const load = () => void loadDie3D().catch(() => {})
    if ('requestIdleCallback' in window) {
      const id = window.requestIdleCallback(load, { timeout: 3000 })
      return () => window.cancelIdleCallback(id)
    }
    const id = setTimeout(load, 1500)
    return () => clearTimeout(id)
  }, [])

  return (
    <section aria-labelledby="welcome-title" className="mx-auto flex w-full max-w-7xl flex-1 flex-col gap-4">
      <div className="grid flex-1 content-center items-center gap-x-6 gap-y-4 lg:grid-cols-[minmax(0,0.9fr)_minmax(0,1.1fr)] lg:grid-rows-[auto_auto] lg:gap-x-8">
        <div className="flex flex-col items-start gap-3 lg:col-start-1 lg:row-start-1 lg:self-end lg:gap-4">
          <p className="eyebrow hidden text-ochre-foreground sm:block [@media(max-height:46rem)]:lg:hidden">{HOME_TEXT.eyebrow}</p>
          <h1
            id="welcome-title"
            ref={headingRef}
            tabIndex={-1}
            className="display-title text-4xl outline-none sm:text-5xl lg:text-6xl 2xl:text-7xl [@media(max-height:46rem)]:lg:text-5xl"
          >
            {/* One line, except on large screens tall enough for two. */}
            <span className="lg:block [@media(max-height:46rem)]:lg:inline">{HOME_TEXT.titleFirst}</span>{' '}
            <span className="lg:block [@media(max-height:46rem)]:lg:inline">{HOME_TEXT.titleSecond}</span>
          </h1>
          <p className="max-w-md text-muted-foreground lg:text-lg">{HOME_TEXT.intro}</p>

          <ol aria-label={HOME_TEXT.stepsLabel} className="hidden flex-col gap-2 [@media(min-height:58rem)]:lg:flex">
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

          {/* The two ways to play: side by side, also on phones (one tap each). */}
          <div className="grid w-full grid-cols-2 gap-3 sm:flex sm:w-auto">
            <Button size="touch" className="w-full gap-2 px-3 sm:w-auto sm:min-w-52 sm:px-6" onClick={onSinglePlayer}>
              <User aria-hidden="true" className="size-5" />
              {HOME_TEXT.singlePlayer}
            </Button>
            <Button
              size="touch"
              variant="outline"
              className="w-full gap-2 px-3 sm:w-auto sm:min-w-52 sm:px-6"
              onClick={onMultiplayer}
            >
              <Users aria-hidden="true" className="size-5" />
              {HOME_TEXT.multiplayer}
            </Button>
          </div>
        </div>

        {account && (
          <div className="@container w-full lg:col-start-1 lg:row-start-2">{account}</div>
        )}

        {/* The world: first on phones and tablets (across both columns), on the right on
            large screens, where its height is capped by the screen's. */}
        <div className="order-first mx-auto w-full max-w-md sm:max-w-lg lg:order-none lg:col-span-1 lg:col-start-2 lg:row-span-2 lg:row-start-1 lg:max-w-[calc((100svh-12rem)*1.25)]">
          <HomeWorld />
        </div>
      </div>

      <footer className="flex flex-wrap items-center gap-x-6 gap-y-2">
        {/* The official emblem, unmodified (GA Art. 17.2): on white, as supplied. */}
        <img src={EU_EMBLEM} alt={EU_EMBLEM_ALT} className="h-10 w-auto bg-white sm:h-12" />
        <p className="max-w-md text-sm text-muted-foreground">{FUNDING_LINE}</p>
        <div className="flex flex-wrap gap-x-4">
          <button type="button" aria-haspopup="dialog" className={FOOTER_LINK} onClick={onOpenHowToPlay}>
            {COMMON_TEXT.howToPlay}
          </button>
          <button type="button" aria-haspopup="dialog" className={FOOTER_LINK} onClick={onOpenAbout}>
            {COMMON_TEXT.about}
          </button>
          <a href="/privacy" className={FOOTER_LINK}>
            {HOME_TEXT.privacy}
          </a>
        </div>
      </footer>
    </section>
  )
}

export default WelcomeView
