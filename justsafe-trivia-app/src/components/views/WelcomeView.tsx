import { useEffect, type ReactNode } from 'react'
import { User, Users } from 'lucide-react'
import HomeWorld from '@/components/home/HomeWorld'
import { loadDie3D } from '@/components/trivia/die3d/loadDie3D'
import { Button } from '@/components/ui/button'
import { useFocusOnMount } from '@/hooks/useFocusOnMount'
import { COMMON_TEXT, HOME_TEXT } from '@/app/appText'
import FundingLineShort from '@/components/layout/FundingLineShort'
import { EU_EMBLEM_ALT, EU_EMBLEM_TRANSPARENT, FUNDING_LINE } from '@/legal/euFunding'

type WelcomeViewProps = {
  onSinglePlayer: () => void
  onMultiplayer: () => void
  // The same How to play and About as the menu.
  onOpenHowToPlay: () => void
  onOpenAbout: () => void
  onOpenPrivacy: () => void
  // The player (components/home/PlayerSummary): who is playing (the way into the
  // Profile), their statistics with their correct answers by category (one way into the
  // Profile) and their last game — secondary to the ways to play, which never need an
  // account.
  player?: { identity: ReactNode; statistics: ReactNode; lastGame: ReactNode }
}

// Large screens: the three pieces above the world are separated by thin lines and air,
// not cards (Proposal A, 2026-11-19).
const PIECE_SEPARATOR = 'lg:border-l lg:border-ink/15 lg:pl-[clamp(1rem,2vw,2.25rem)]'

const FOOTER_LINK =
  'inline-flex min-h-11 items-center rounded-md px-1 font-semibold underline underline-offset-4 hover:no-underline focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-ring max-lg:relative max-lg:min-h-0 max-lg:after:absolute max-lg:after:-inset-x-1 max-lg:after:-inset-y-2'

// The start screen (V5.2; Proposal A, 2026-11-19): one composition with the JUSTSAFE
// world (a game board with the die).
// - Large screens (from 1024px), about one third + two thirds: on the left what to do —
//   the title, the line about the game, the three steps, the two ways to play (one above
//   the other under 1280px). On the right one area: a row of three pieces of equal width
//   — who is playing, the statistics, the correct answers by category — and under it the
//   last game (under who is playing, its foot level with the ways to play) and the world
//   (under the statistics and categories), as tall as the left column's height leaves (at
//   least a minimum), so its bottom meets the left column's (2026-11-19).
// - Tablets: the world on top, who is playing, then the text and the last game beside the
//   statistics and the categories; phones: one column (the world first visually only:
//   the reading order starts with who is playing).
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
      {/* Large screens: the grid keeps its content's height (centred in the page), so the
          world's row ends where the left column ends. */}
      <div className="grid flex-1 content-center items-center max-sm:content-start gap-x-[clamp(1rem,2.2vw,2.5rem)] gap-y-[clamp(0.75rem,2.2svh,1.75rem)] md:grid-cols-2 md:[grid-template-areas:'world_world'_'identity_identity'_'hero_stats'_'last_stats'] md:max-lg:grid-cols-1 md:max-lg:[grid-template-areas:'world'_'identity'_'hero'] lg:my-auto lg:flex-none lg:grid-cols-[minmax(17rem,3fr)_repeat(3,minmax(0,2fr))] lg:grid-rows-[auto_1fr] lg:items-stretch lg:gap-x-0 lg:gap-y-[clamp(0.75rem,2svh,1.5rem)] lg:[grid-template-areas:'hero_identity_stats_stats'_'hero_last_world_world']">
        {/* Who is playing: first in the reading order; the first of the three pieces at the
            top of the right side on large screens. */}
        {player && (
          <div className="flex md:[grid-area:identity] lg:min-w-0 lg:self-start lg:pr-[clamp(1rem,2vw,2.25rem)]">
            {player.identity}
          </div>
        )}

        {/* Large screens (2026-11-20): as tall as the right side — the introduction at the
            top (a little more air between its parts, shrinking on short screens), the ways
            to play at the bottom, level with the last game beside them. */}
        <div className="flex flex-col items-start gap-[clamp(0.75rem,1.8svh,1.25rem)] md:self-start md:[grid-area:hero] lg:self-stretch lg:pr-[clamp(2rem,4vw,5.5rem)]">
          <p className="eyebrow hidden text-ochre-foreground sm:block sm:max-lg:hidden lg:mb-[clamp(0.25rem,1.6svh,0.75rem)]">{HOME_TEXT.eyebrow}</p>
          <h1
            id="welcome-title"
            ref={headingRef}
            tabIndex={-1}
            className="display-title text-[calc(var(--text-scale)*clamp(2.25rem,min(1.1rem+3.4vw,7.5svh),5rem))] outline-none lg:mb-[clamp(0rem,1svh,0.5rem)]"
          >
            {/* One line, except on large screens tall enough for two. */}
            <span className="lg:block [@media(max-height:46rem)]:lg:inline">{HOME_TEXT.titleFirst}</span>{' '}
            <span className="lg:block [@media(max-height:46rem)]:lg:inline">{HOME_TEXT.titleSecond}</span>
          </h1>
          {/* Phones and tablets (mobile review, 2026-11-24): one short line; the three steps
              are in How to play. */}
          <p className="max-w-[34rem] text-muted-foreground max-lg:hidden lg:mb-[clamp(0.25rem,1.8svh,1rem)] lg:text-lg">{HOME_TEXT.intro}</p>
          <p className="text-muted-foreground lg:hidden">{HOME_TEXT.introShort}</p>

          {/* Part of the introduction (every size): the three things the game is about. */}
          <ol aria-label={HOME_TEXT.stepsLabel} className="flex flex-col gap-1.5 max-lg:hidden lg:gap-[clamp(0.5rem,1.8svh,1rem)]">
            {HOME_TEXT.steps.map((step, index) => (
              <li key={step} className="flex items-center gap-3 font-bold lg:text-lg">
                <span
                  aria-hidden="true"
                  className="grid size-7 shrink-0 place-items-center rounded-full bg-primary text-sm font-bold text-primary-foreground"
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
          <div className="grid w-full grid-cols-2 gap-3 sm:flex sm:w-auto lg:mt-auto lg:grid lg:w-full lg:grid-cols-1 xl:grid-cols-2">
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
        </div>

        {/* The last game: under the ways to play on phones; on tablets under the text; on
            large screens under who is playing (the second column of the right side), its
            foot level with the ways to play, the world beside it. */}
        {player && (
          // Phones and tablets: on the Profile only (mobile review, 2026-11-24).
          <div className="flex min-w-0 max-lg:hidden md:self-start md:[grid-area:last] lg:self-end lg:pr-[clamp(1rem,2vw,2.25rem)]">
            {player.lastGame}
          </div>
        )}

        {player && (
          <>
            {/* The statistics and the correct answers by category: one target across the
                second and third pieces (the line between them is drawn inside it). */}
            <div className={`flex w-full max-w-md flex-col max-lg:hidden md:self-start md:[grid-area:stats] lg:max-w-none lg:min-w-0 lg:self-stretch ${PIECE_SEPARATOR}`}>
              {player.statistics}
            </div>
          </>
        )}

        {/* The world: first on phones and tablets, smaller there so the ways to play stay
            near the top (phones: at most 56% of the width and a third of the height;
            tablets: capped by the height too). Large screens: under the statistics and the
            categories, centred, as tall as the row the left column leaves it (at least a minimum, at
            most its width allows), its bottom on the left column's bottom; never cropped
            (its own 5:4 drawing sits at the bottom of that space). */}
        {/* Phones (2026-11-25): larger, as the height allows (what else Home shows is about
            27.5rem), and at the top, near the header — not centred in empty space. */}
        <div className="order-first mx-auto w-full max-w-[min(18rem,56vw,calc(33svh*1.25))] max-sm:max-w-[min(24rem,82vw,calc((100svh-27.5rem)*1.25))] sm:max-w-sm md:max-w-[min(32rem,calc((100svh-24rem)*1.25))] md:[grid-area:world] lg:relative lg:order-none lg:mx-0 lg:min-h-[clamp(15rem,40svh,28rem)] lg:max-w-none lg:[grid-area:world]">
          <div className="lg:absolute lg:inset-0 lg:flex lg:items-end lg:justify-center">
            <div className="lg:flex lg:aspect-[5/4] lg:h-full lg:max-w-full lg:items-end">
              <HomeWorld />
            </div>
          </div>
        </div>
      </div>

      {/* Phones and tablets (mobile review, 2026-11-24/25): the emblem at its legible height
          and the grant beside it (stacked on phones); How to play, About and Privacy are in
          the menu, and back as a small row under them on phones tall enough (48rem: the room
          is there, never a scroll for them). */}
      <footer className="flex flex-wrap items-center gap-x-6 gap-y-2 max-lg:grid max-lg:grid-cols-[auto_minmax(0,1fr)] max-lg:gap-x-3 max-lg:gap-y-1">
        {/* The official emblem, unmodified (GA Art. 17.2): its version without a background,
            on the page's ground (2026-12-09). */}
        <img src={EU_EMBLEM_TRANSPARENT} alt={EU_EMBLEM_ALT} className="h-10 w-auto max-lg:max-w-none sm:h-12" />
        <p className="max-w-md text-sm text-muted-foreground max-lg:hidden">{FUNDING_LINE}</p>
        <FundingLineShort className="min-w-0 text-muted-foreground" />
        <div className="flex flex-wrap gap-x-4 max-lg:hidden max-lg:col-span-full max-lg:gap-x-4 max-lg:text-sm max-lg:leading-tight [@media(width<40rem)_and_(height>=48rem)]:flex">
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
