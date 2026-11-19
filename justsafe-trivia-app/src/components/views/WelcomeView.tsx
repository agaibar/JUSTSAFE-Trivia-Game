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
  onOpenPrivacy: () => void
  // The player (components/home/PlayerSummary): who is playing (the way into the
  // Profile), their statistics and their last game — secondary to the ways to play,
  // which never need an account.
  player?: { identity: ReactNode; statistics: ReactNode; lastGame: ReactNode }
}

const FOOTER_LINK =
  'inline-flex min-h-11 items-center rounded-md px-1 font-semibold underline underline-offset-4 hover:no-underline focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-ring'

// The start screen (V5.2, with the player summary, 2026-11-18): one composition around
// the JUSTSAFE world (a game board with the die), the main visual.
// - Large screens, three zones (compact from 1024px: narrower sides, the ways to play one
//   above the other; full from 1280px): on the left what to do — the title, the line about the
//   game, the steps (where the height allows), the two ways to play, the last game; in
//   the centre the world, as large as its column and the height allow (it never pushes
//   the page down), with some air on both sides and at most 44% of the window's width, so
//   it never crowds the text on laptops; on the right the player — who is playing, then their statistics —
//   one column centred with the world. The side columns keep to their content's width.
// - Tablets: the world on top, who is playing, then the text beside the statistics; phones: one column (the world first visually only: the reading
//   order starts with who is playing).
// The title, gaps and world scale continuously with the window (clamp/min). Text size
// settings scale the text; when it no longer fits, the page simply scrolls.
function WelcomeView({
  onSinglePlayer,
  onMultiplayer,
  onOpenHowToPlay,
  onOpenAbout,
  onOpenPrivacy,
  player,
}: WelcomeViewProps) {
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
    <section aria-labelledby="welcome-title" className="mx-auto flex w-full flex-1 flex-col gap-[clamp(0.75rem,2svh,1.5rem)]">
      <div className="grid flex-1 content-center items-center gap-x-[clamp(1rem,2.2vw,2.5rem)] gap-y-[clamp(0.75rem,2.2svh,1.75rem)] md:grid-cols-2 md:[grid-template-areas:'world_world'_'identity_identity'_'hero_stats'] lg:grid-cols-[minmax(14rem,17rem)_minmax(0,1fr)_minmax(13rem,15rem)] lg:grid-rows-[auto_auto] lg:[grid-template-areas:'hero_world_identity'_'hero_world_stats'] xl:grid-cols-[minmax(15rem,22rem)_minmax(0,1fr)_minmax(13rem,16rem)]">
        {/* Who is playing: first in the reading order; at the top of the right side on large
            screens, above the statistics. */}
        {player && <div className="flex md:[grid-area:identity] lg:self-end lg:[grid-area:identity]">{player.identity}</div>}

        <div className="flex flex-col items-start gap-[clamp(0.75rem,1.8svh,1.25rem)] md:self-start md:[grid-area:hero] lg:self-center lg:[grid-area:hero]">
          <p className="eyebrow hidden text-ochre-foreground sm:block">{HOME_TEXT.eyebrow}</p>
          <h1
            id="welcome-title"
            ref={headingRef}
            tabIndex={-1}
            className="display-title text-[calc(var(--text-scale)*clamp(2.25rem,min(1.1rem+3.4vw,7.5svh),5rem))] outline-none"
          >
            {/* One line, except on large screens tall enough for two. */}
            <span className="lg:block [@media(max-height:46rem)]:lg:inline">{HOME_TEXT.titleFirst}</span>{' '}
            <span className="lg:block [@media(max-height:46rem)]:lg:inline">{HOME_TEXT.titleSecond}</span>
          </h1>
          <p className="max-w-[34rem] text-muted-foreground lg:text-lg">{HOME_TEXT.intro}</p>

          <ol aria-label={HOME_TEXT.stepsLabel} className="hidden flex-col gap-2 [@media(min-height:52rem)]:xl:flex">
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

          {/* The two ways to play: side by side, also on phones (one tap each). On large
              screens they share the left column's width (never wider than it, so they never
              run under the world): one above the other under 1280px, side by side above. */}
          <div className="grid w-full grid-cols-2 gap-3 sm:flex sm:w-auto lg:grid lg:w-full lg:grid-cols-1 xl:grid-cols-2">
            <Button size="touch" className="w-full gap-2 px-3 sm:w-auto sm:min-w-52 sm:px-6 lg:w-full lg:min-w-0 lg:px-3" onClick={onSinglePlayer}>
              <User aria-hidden="true" className="size-5" />
              {HOME_TEXT.singlePlayer}
            </Button>
            <Button
              size="touch"
              variant="outline"
              className="w-full gap-2 px-3 sm:w-auto sm:min-w-52 sm:px-6 lg:w-full lg:min-w-0 lg:px-3"
              onClick={onMultiplayer}
            >
              <Users aria-hidden="true" className="size-5" />
              {HOME_TEXT.multiplayer}
            </Button>
          </div>

          {player?.lastGame}
        </div>

        {player && (
          <div className="flex w-full max-w-md flex-col md:self-start md:[grid-area:stats] lg:max-w-none lg:self-start lg:[grid-area:stats]">
            {player.statistics}
          </div>
        )}

        {/* The world: first on phones and tablets, smaller there so the ways to play stay
            near the top (phones: at most 56% of the width and a third of the height;
            tablets: capped by the height too); in the centre on large screens, as large as
            its column and the height allow. */}
        <div className="order-first mx-auto w-full max-w-[min(18rem,56vw,calc(33svh*1.25))] sm:max-w-sm md:max-w-[min(32rem,calc((100svh-24rem)*1.25))] md:[grid-area:world] lg:order-none lg:w-[min(100%-2.5rem,calc((100svh-12.5rem)*1.3),44vw)] xl:w-[min(100%,calc((100svh-12.5rem)*1.3),44vw)] lg:max-w-none lg:self-center lg:[grid-area:world]">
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
          <button type="button" aria-haspopup="dialog" className={FOOTER_LINK} onClick={onOpenPrivacy}>
            {HOME_TEXT.privacy}
          </button>
        </div>
      </footer>
    </section>
  )
}

export default WelcomeView
