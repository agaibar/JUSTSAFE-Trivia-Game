import { useEffect, useRef, type ReactNode } from 'react'
import { Backpack, CircleHelp } from 'lucide-react'
import PlayerBadge from '@/components/quiz/PlayerBadge'
import PlayingMark from '@/components/quiz/PlayingMark'
import TriviaKitMap, { type KitCore } from '@/components/trivia/TriviaKitMap'
import TriviaKitPiece, { type KitPieceHighlight } from '@/components/trivia/TriviaKitPiece'
import {
  FINAL_PENDING_STATUS,
  KIT_COMPLETE_STATUS,
  KIT_ROW_LABEL,
  PLAYING_NOW,
  playerKitLabel,
  REWARD_FLIGHT_KIT_NAME,
  YOUR_TURN_TITLE,
} from '@/components/trivia/triviaText'
import type { TriviaPiece } from '@/core/trivia/triviaProgress'
import { cn } from '@/lib/utils'
import type { Category, CategoryId } from '@/types/question'
import type { PlayerColor } from '@/types/quiz'
import { PLAYER_NAME_ONE_LINE } from '@/components/quiz/playerNames'

type TriviaKitRowProps = {
  // The player whose Kit this is (one player, or the active player on One device).
  playerId: string
  pieces: { category: Category; piece: TriviaPiece }[]
  // The piece the last answer improved (only while its learning state is shown).
  highlight?: { categoryId: CategoryId; kind: KitPieceHighlight }
  // One device: whose Kit this is, shown above the pieces. Several devices: `others` on
  // every device but its player's, which then shows "Ana's Resilience Kit".
  // One device, `lead` (2026-11-24): from 1024px the player's name is the top of this card,
  // one block with their Kit, beside the other players' strip (TriviaPlayersPanel).
  // `mobileLead` (2026-11-25): the same band below 1024px only. Several devices now pass
  // `lead` as One device does (2026-12-10), so the band is there at every size.
  owner?: {
    name: string
    number: number
    color?: PlayerColor
    others?: boolean
    // Several devices: this device's own turn — the compact bar says "Your turn".
    yourTurn?: boolean
    // The turn's soft pulse on the active player's card: One device, and the device whose
    // turn it is (never a device waiting for another player).
    pulse?: boolean
    lead?: boolean
    mobileLead?: boolean
    label?: string
  }
  // The category being played now (after the roll): marked in the Kit.
  activeCategoryId?: CategoryId
  // The four pieces: the final question still to answer, or answered right (complete).
  core?: Exclude<KitCore, 'none'>
  // Its place in the game's layout (TriviaGame).
  className?: string
  // While a question or its learning state is open (2026-12-15): only the small progress
  // bar at the top, at every size (the phone's bar) — no large Kit. The large Kit shows
  // for a moment when a part is won (TriviaKitSpotlight).
  compact?: boolean
  // Compact, One device (2026-12-17): the other players, small, at the right of the active
  // player's card (TriviaOthersStrip); the pieces then take their own row under them.
  aside?: ReactNode
  // Compact: the large Kit is in the spotlight (a part was won) — the piece receiving the
  // part is marked; the four pieces keep their size and place.
  receivingCategoryId?: CategoryId
}

// The Resilience Kit of the player who is playing, always visible during a Trivia game:
// four pieces, sticky at the top of the game area so progress can be checked at any
// moment (also while scrolling the learning state). Narrow screens show icon + progress;
// the name appears from 640px. Every piece has a full accessible name. Desktop: the Kit
// itself (V5.2) above the pieces, which then name each part of it.
function TriviaKitRow({
  playerId,
  pieces,
  highlight,
  owner,
  activeCategoryId,
  core,
  className,
  compact = false,
  aside,
  receivingCategoryId,
}: TriviaKitRowProps) {
  const ref = useRef<HTMLElement>(null)

  // Tells the page how tall the sticky bar is (scroll-padding-top in index.css), so
  // focused or scrolled-to content never ends up under it. From 1024px the Kit is a side
  // column, not a bar over the content: no padding.
  useEffect(() => {
    const element = ref.current
    if (!element) return
    const root = document.documentElement
    const side = window.matchMedia('(min-width: 64rem)')
    // Compact (a question, 2026-12-16): not stuck — it flows with the question.
    const update = () =>
      root.style.setProperty('--sticky-top', side.matches || compact ? '0px' : `${element.offsetHeight}px`)
    update()
    const observer = new ResizeObserver(update)
    observer.observe(element)
    return () => {
      observer.disconnect()
      root.style.removeProperty('--sticky-top')
    }
  }, [compact])

  if (compact) {
    // While a question or its learning state is open (2026-12-15/16): no card behind it — the
    // pieces float on the world, in the same column as the question and its answers (the
    // caller places it). Multiplayer: only the player answering, their pieces at the right
    // (the other players are left to screen readers here). The final question is said on
    // the question card only (not here). Phones: the player's card above the pieces.
    const lead = owner && (owner.lead || owner.mobileLead)
    return (
      <section
        ref={ref}
        aria-labelledby="kit-row-title"
        data-kit-bar=""
        // Phones (2026-12-17): one top block — the active player's card at the left, the others
        // at its right (two to a line, a third centred under them, the block centred against
        // the card), the active player's pieces right under both.
        className="trivia-kit-row trivia-kit-bar flex min-w-0 flex-col gap-2 max-sm:grid max-sm:grid-cols-[minmax(0,1fr)_auto] max-sm:items-center max-sm:gap-x-2 lg:gap-3 h-short:lg:gap-2"
      >
        {/* The other players (2026-12-17, every multiplayer game): from 640px centred on their
            own line, above the active player; phones: at the active player's right. */}
        {/* Phones (2026-12-18): always the room three others take (two to a line, one under),
            the chips centred in it — so the active player's card keeps one size whether
            one, two or three others play. */}
        {aside && (
          <div className="flex min-w-0 justify-center max-sm:col-start-2 max-sm:row-start-1 max-sm:w-[11.25rem] max-sm:flex-wrap max-sm:content-center max-sm:gap-1">
            {aside}
          </div>
        )}
        {/* Then the player answering and their Kit, one line: [player] [their Kit]. Desktop
            (2026-12-17): no card around the five — each floats on the world with its own. */}
        <div
          className={cn(
            // Phones: its parts join the block above (the card at the left, the pieces under).
            'flex min-w-0 flex-col gap-2 max-sm:contents sm:flex-row sm:items-center sm:gap-3',
            lead && 'lg:gap-2',
          )}
        >
        {lead && (
          <>
            {/* Decorative: the players' list (for screen readers) says whose turn it is. */}
            <div
              key={`lead-${playerId}`}
              aria-hidden="true"
              data-kit-lead=""
              className={cn(
                'trivia-lead-in flex max-w-full min-w-0 items-center gap-2 self-start rounded-full border-2 border-ink bg-[color-mix(in_oklab,var(--primary)_12%,var(--card))] py-1 pr-2 pl-1 shadow-[0_3px_0_var(--ink)] sm:max-w-[42%] sm:shrink-0 sm:self-auto',
                // Desktop: a card of its own beside their pieces (its ink outline and lift), as
                // tall as them.
                'lg:self-stretch lg:rounded-2xl lg:pr-3 lg:pl-1.5',
                // Phones (2026-12-17): the column's width, two lines — the name, then the turn
                // and ▶ — as tall as the others beside it.
                'max-sm:col-start-1 max-sm:row-start-1 max-sm:w-full max-sm:self-center max-sm:py-1.5 max-sm:@container',
                owner.pulse && 'trivia-active-pulse',
              )}
            >
              <PlayerBadge number={owner.number} color={owner.color} active label={owner.label} className="size-8 lg:size-10" />
              <span className="flex min-w-0 items-center gap-2 max-sm:flex-1 max-sm:flex-col max-sm:items-start max-sm:gap-0">
                {/* A long name gives way ("Adriansss…"); read whole, and whole in its tooltip. */}
                <span
                  title={owner.name}
                  className={cn('min-w-0 max-w-[14rem] text-lg leading-tight font-bold max-sm:max-w-full lg:max-w-[9.5rem] lg:text-xl', PLAYER_NAME_ONE_LINE)}
                >
                  {owner.name}
                </span>
                <span className="flex shrink-0 items-center gap-2 max-sm:gap-1">
                  {/* Phones: only where it fits beside a readable name; else ▶ alone says it. */}
                  <span className="shrink-0 text-base font-semibold whitespace-nowrap text-primary max-sm:text-sm max-sm:@max-[9.25rem]:hidden">
                    {owner.yourTurn ? YOUR_TURN_TITLE : PLAYING_NOW}
                  </span>
                  <PlayingMark className="size-6 max-sm:size-5" />
                </span>
              </span>
            </div>
          </>
        )}
        <h2 id="kit-row-title" className="sr-only">
          {owner ? playerKitLabel(owner.name) : KIT_ROW_LABEL}
        </h2>
        <ul
          key={playerId}
          className="trivia-kit-swap trivia-kit-bar-pieces grid min-w-0 flex-1 grid-cols-4 gap-1.5 max-sm:col-span-2 max-sm:row-start-2 sm:gap-2"
        >
          {pieces.map(({ category, piece }) => (
            <TriviaKitPiece
              key={category.id}
              variant="full"
              category={category}
              piece={piece}
              playerId={playerId}
              highlight={highlight?.categoryId === category.id ? highlight.kind : undefined}
              active={category.id === activeCategoryId}
              compact
              receiving={category.id === receivingCategoryId}
            />
          ))}
        </ul>
        </div>
      </section>
    )
  }

  return (
    <section
      ref={ref}
      aria-labelledby="kit-row-title"
      className={cn(
        'trivia-kit-row',
        // Phones and tablets: a full-width bar stuck to the top of the screen.
        // Opaque, never blurred: the category world behind it stays crisp (V5.2).
        'sticky top-0 z-10 -mx-4 border-b border-border bg-background px-4 py-1 sm:-mx-6 sm:px-6 sm:py-2',
        // Desktop (2026-11-20): the game's visual anchor — a card the height of its column
        // (never taller than the window: it stays stuck while a long learning state
        // scrolls), its content centred in it; the Kit itself takes what the title and the
        // four pieces leave.
        // 2026-12-16: only as tall as its content (no tall empty card on a tall window), its
        // top level with the game's; the Kit's size comes from the window (trivia.css).
        'lg:top-6 lg:mx-0 lg:flex lg:max-h-[calc(100svh-7rem)] lg:flex-col lg:self-start lg:rounded-2xl lg:border-2 lg:p-4 xl:p-5 h-short:lg:top-3 h-short:lg:max-h-[calc(100svh-5rem)] h-short:xl:p-4',
        // 2026-12-16: a lighter surface than a white card — a warm wash of the reward's gold
        // fading into the card, a soft lift — so the Kit, in relief (trivia.css), leads.
        // 2026-12-16 (review): the white card stays — it reads well, with the player's band —
        // with only a hint of gold at its top and a soft lift.
        'lg:border-[color-mix(in_oklab,var(--reward-border)_35%,var(--border))] lg:bg-[linear-gradient(180deg,color-mix(in_oklab,var(--reward-surface)_40%,var(--card))_0%,var(--card)_35%)] lg:shadow-[0_8px_24px_-12px_rgb(43_20_51/0.45)]',
        // One device: the players' tracker is above it, so the same Kit in every phase.
        // One device, lead: the card starts at the strip's top, its name band inside it.
        owner && !owner.lead && 'lg:max-h-[calc(100svh-15rem)] h-short:lg:max-h-[calc(100svh-8.75rem)]',
        className,
      )}
    >
      {(owner?.lead || owner?.mobileLead) && (
        // From 1024px: whose turn it is, the top of the Kit's card (as wide as it, joined to
        // it), as marked as in the strip: the tint, the ink line, their colour, the gold
        // play mark. A new band per player: the next player slides into this first place.
        // Decorative: the strip says it to screen readers (aria-current, "Playing now").
        <div
          key={`lead-${playerId}`}
          aria-hidden="true"
          data-kit-lead=""
          className={cn(
            'trivia-lead-in hidden items-center gap-2.5 rounded-t-[calc(1rem-2px)] border-b-2 border-ink bg-[color-mix(in_oklab,var(--primary)_10%,var(--card))] lg:-mx-4 lg:-mt-4 lg:mb-3 lg:px-4 lg:py-2.5',
            owner.lead && 'lg:flex',
            owner.pulse && 'trivia-active-pulse trivia-active-pulse-inset',
            // Phones and tablets (mobile review, 2026-11-24): the same band, compact, right
            // above the Kit — "Ana · Playing now" replaces "Your Resilience Kit".
            'max-lg:mb-1 max-lg:flex max-lg:gap-2 max-lg:rounded-lg max-lg:border-2 max-lg:px-2 max-lg:py-0.5 sm:max-lg:mb-1.5',
            'xl:-mx-5 xl:-mt-5 xl:px-5 h-short:lg:py-2 h-short:xl:-mx-4 h-short:xl:-mt-4 h-short:xl:px-4',
          )}
        >
          <PlayerBadge number={owner.number} color={owner.color} active label={owner.label} className="max-lg:size-7" />
          {/* One line, then "…": the band keeps its height (whole in its tooltip). */}
          <span title={owner.name} className={cn('min-w-0 flex-1 text-lg leading-tight font-bold max-lg:flex-initial max-lg:text-base 2xl:text-xl', PLAYER_NAME_ONE_LINE)}>
            {owner.name}
          </span>
          {/* From 1024px too (2026-12-17): "Playing now" beside ▶, at the band's right; a long
              name gives way first ("Adrians…"), never these two. */}
          <span className="shrink-0 text-sm font-semibold whitespace-nowrap text-primary lg:text-base">{PLAYING_NOW}</span>
          <PlayingMark className="max-lg:ml-auto max-lg:size-6" />
        </div>
      )}
      {owner ? (
        // One device: the Kit of the player whose turn it is. Their name is in the turn
        // tracker just above, so it is not repeated: "Your Resilience Kit", with their
        // number (it stays visible when the bar sticks to the top of a phone screen).
        <h2
          id="kit-row-title"
          className={cn(
            'mb-1 flex items-center gap-1.5 text-xs font-semibold sm:mb-1.5 sm:text-sm lg:mb-3 lg:text-lg',
            // Lead, phones and tablets: the band above says whose Kit it is (screen readers
            // still hear "Ana's Resilience Kit").
            (owner.lead || owner.mobileLead) && 'max-lg:sr-only',
          )}
        >
          <PlayerBadge
            number={owner.number}
            color={owner.color}
            active
            // Lead: their circle is on the band above, from 1024px.
            className={cn('size-5 border text-xs lg:size-7 lg:border-2 lg:text-sm', owner.lead && 'lg:hidden')}
          />
          {/* Phones: "Your Resilience Kit" (the bar sticks to the top: the number keeps
              the context). Desktop: "Ana · Your Resilience Kit", the large Kit of the one
              player highlighted in the tracker. Screen readers: "Ana's Resilience Kit". */}
          <span className="sr-only">{playerKitLabel(owner.name)}</span>
          {owner.others ? (
            <span aria-hidden="true" className="min-w-0 [overflow-wrap:anywhere]">
              {/* Lead (Several devices, 2026-12-10): the band above already names the
                  player, so not twice — "Resilience Kit". */}
              {owner.lead ? REWARD_FLIGHT_KIT_NAME : playerKitLabel(owner.name)}
            </span>
          ) : (
            <span aria-hidden="true" className="min-w-0">
              {/* A short window: "Your Resilience Kit" only, on one line — the name is
                  highlighted in the tracker just above (2026-11-20). */}
              <span className={cn('hidden font-bold [overflow-wrap:anywhere] h-short:lg:hidden', !owner.lead && 'lg:inline')}>
                {owner.name} ·{' '}
              </span>
              {KIT_ROW_LABEL}
            </span>
          )}
        </h2>
      ) : (
        // One player: implied on a phone; a visible title in the desktop side column.
        <h2 id="kit-row-title" className="sr-only lg:not-sr-only lg:mb-3 lg:block lg:text-lg lg:font-semibold">
          {KIT_ROW_LABEL}
        </h2>
      )}
      {/* Desktop: the Kit as one object; decorative, the pieces below say the same. A new
          one per player: when the turn passes, the new player's Kit arrives. */}
      <TriviaKitMap
        key={`map-${playerId}`}
        pieces={pieces}
        playerId={playerId}
        activeCategoryId={activeCategoryId}
        highlight={highlight}
        core={core ?? 'none'}
        // Desktop: as large as the column's height allows (what the title and the four
        // pieces leave of it), square, never wider than the column nor larger than a
        // poster (2026-11-20).
        className="trivia-kit-swap trivia-kit-big mx-auto mb-3 hidden lg:block xl:mb-4"
      />
      {/* A new list per player: when the turn passes, the new player's Kit arrives.
          Desktop: two by two (2026-11-20), each piece keeping its icon, name and parts. */}
      {/* Every row as tall as the tallest tile (lg:auto-rows-fr): larger text reflows a tile,
          and the four keep one size. */}
      <ul key={playerId} className="trivia-kit-swap grid grid-cols-4 gap-1.5 sm:gap-2 lg:auto-rows-fr lg:grid-cols-2 lg:gap-2">
        {pieces.map(({ category, piece }) => (
          <TriviaKitPiece
            key={category.id}
            variant="full"
            category={category}
            piece={piece}
            playerId={playerId}
            highlight={highlight?.categoryId === category.id ? highlight.kind : undefined}
            active={category.id === activeCategoryId}
          />
        ))}
      </ul>
      {/* The four pieces: the final question to answer, then the complete Kit — in words,
          on every screen (the Kit's core says it in gold from 1024px only). */}
      {core && (
        <p
          key={core}
          data-kit-status=""
          data-player-id={playerId}
          className={cn(
            'trivia-kit-status mt-1.5 flex items-center justify-center gap-1.5 rounded-full border-2 px-2 py-0.5 text-sm font-bold sm:mt-2 lg:mt-3 lg:text-base',
            core === 'complete' ? 'border-reward-border bg-reward text-foreground' : 'border-reward-border bg-card text-reward-foreground',
          )}
        >
          {core === 'complete' ? (
            <Backpack aria-hidden="true" className="size-4 shrink-0 lg:size-5" />
          ) : (
            <CircleHelp aria-hidden="true" className="size-4 shrink-0 lg:size-5" />
          )}
          {core === 'complete' ? KIT_COMPLETE_STATUS : FINAL_PENDING_STATUS}
        </p>
      )}
    </section>
  )
}

export default TriviaKitRow
