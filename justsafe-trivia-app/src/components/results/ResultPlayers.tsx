import { createElement, useEffect, useId, useRef, type CSSProperties, type ReactNode } from 'react'
import { ChevronDown } from 'lucide-react'
import PlayerBadge from '@/components/quiz/PlayerBadge'
import { defaultPlayerName } from '@/components/quiz/quizText'
import { SEE_QUESTIONS } from '@/history/historyText'
import { cn } from '@/lib/utils'
import type { PlayerColor } from '@/types/quiz'
import { PLAYER_NAME_ONE_LINE } from '@/components/quiz/playerNames'

// The players of a game's result with several players (the Quiz on One device, Trivia on
// One device and on several devices), 2026-11-23: compact cards, two to a row where there is
// room (desktop, tablet; standard text), one column on phones and with larger text. The
// cards of a row are as tall as each other; an open player takes the whole row for their
// questions, the others stay compact around it, in the same order.
// `uniform` (nobody open, 2026-11-24): every card as tall as the tallest, so a name on two
// lines never makes one card or one row stand out. An open player's row grows on its own.
export function ResultPlayersGrid({ children, label, uniform = false }: { children: ReactNode; label?: string; uniform?: boolean }) {
  return (
    <ul
      aria-label={label}
      className={cn(
        'grid grid-cols-[minmax(0,1fr)] gap-3 md:standard-text:grid-cols-2 md:standard-text:gap-4 h-short:md:standard-text:gap-3',
        uniform && 'auto-rows-fr',
      )}
    >
      {children}
    </ul>
  )
}

type ResultPlayerCardProps = {
  // 1-based: the player's number (setup order), seen small beside the name.
  number: number
  name: string
  // One device: the player's identity colour for the game (their circle, without the number).
  color?: PlayerColor
  // The heading level of the player's name on the screen.
  headingLevel: 2 | 3
  // The player who completed the Kit first: a gold frame (with its label among the tags).
  first?: boolean
  // Achievements in words ("First to complete", "Most correct answers").
  tags?: ReactNode
  // The player's result in brief, in words: their score (Quiz), their Kit's state (Trivia).
  summary: ReactNode
  // A picture that is the result itself (Trivia: the player's Kit), 2026-11-23: on the left
  // half of the card, on white, as tall as the card allows (from 32rem of card, the picture
  // fills its half's height: size it with @lg: classes; narrower, it sits above the words).
  // Absent: the name in a band across the top (Quiz).
  visual?: ReactNode
  open: boolean
  onToggle: () => void
  // The player's questions and answers, built only while open.
  children: () => ReactNode
  className?: string
  style?: CSSProperties
}

// One player: the number and the nickname (the number for screen readers too, unless the
// name is the default "Player n"), their achievements, their result in brief, and an
// evident button that opens their questions and answers in the card.
export function ResultPlayerCard({
  number,
  name,
  color,
  headingLevel,
  first = false,
  tags,
  summary,
  visual,
  open,
  onToggle,
  children,
  className,
  style,
}: ResultPlayerCardProps) {
  const panelId = useId()
  // Opened, the card takes the whole row: when its top ends up low on the screen (or above
  // it), it is brought near the top, its questions under it.
  const cardRef = useRef<HTMLLIElement>(null)
  useEffect(() => {
    const card = cardRef.current
    if (!open || !card?.scrollIntoView) return
    const { top } = card.getBoundingClientRect()
    if (top < 0 || top > window.innerHeight * 0.4) card.scrollIntoView({ block: 'start' })
  }, [open])

  const heading = createElement(
    `h${headingLevel}`,
    // One line (2026-11-24): a long name ends in "…", the card keeps its size (read whole,
    // and whole in its tooltip).
    { className: cn('min-w-0 flex-[1_1_7rem] text-lg leading-tight font-bold', PLAYER_NAME_ONE_LINE), title: name },
    name !== defaultPlayerName(number) && <span className="sr-only">{defaultPlayerName(number)}: </span>,
    name,
  )
  // Clearly a button: a pill with the action in words (as on the recent games' cards) and
  // its chevron. 2026-11-24: its hit area stretches over the whole top of the card (the
  // name, the result, the Kit): a click or tap anywhere there opens or closes it — still
  // one real button, the same for the keyboard and screen readers (its name and
  // aria-expanded), and hovering anywhere there lights the pill, so the zone is seen as
  // the toggle. Open, the pill is filled and its chevron turned.
  const button = (
    <button
      type="button"
      aria-expanded={open}
      aria-controls={panelId}
      aria-label={`${SEE_QUESTIONS}: ${name}`}
      onClick={onToggle}
      className={cn(
        'group inline-flex min-h-11 shrink-0 cursor-pointer items-center gap-1.5 rounded-full after:absolute after:inset-0 border-2 border-primary bg-card px-3.5 text-left text-base font-semibold text-primary transition-colors hover:bg-primary/10 focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-ring aria-expanded:bg-primary aria-expanded:text-primary-foreground motion-reduce:transition-none',
        visual ? 'self-start' : 'ml-auto',
      )}
    >
      {SEE_QUESTIONS}
      <ChevronDown
        aria-hidden="true"
        className={cn('size-5 shrink-0 transition-transform motion-reduce:transition-none', open && 'rotate-180')}
      />
    </button>
  )

  return (
    <li
      ref={cardRef}
      style={style}
      className={cn(
        // A container: its parts side by side when the card has room (32rem).
        'card-game @container flex min-w-0 scroll-mt-4 flex-col',
        // With a picture: everything inside is clipped to the card's rounded edge, so no
        // surface shows past its outline.
        visual && 'overflow-hidden',
        open && 'md:col-span-full',
        // The first Kit: a gold frame (and its label), never a rank.
        first && 'outline-3 outline-offset-3 outline-reward-border',
        className,
      )}
    >
      {visual ? (
        <div
          className={cn(
            // relative: the button's hit area covers this whole top of the card.
            'relative grid flex-1 grid-cols-[minmax(0,1fr)] @lg:grid-cols-2',
            // Side by side, the picture fills its half's height (a visual prop sized for it):
            // the card grows with the window, more when it is open, so the picture does too.
            '@lg:min-h-[clamp(9rem,24svh,15rem)]',
            open && '@lg:min-h-[clamp(12rem,40svh,20rem)]',
          )}
        >
          {/* The picture on white, a clear line between it and the words (on the JUSTSAFE
              ochre surface). */}
          <div className="relative grid place-items-center border-b-2 border-ink bg-card p-2 @lg:border-r-2 @lg:border-b-0">
            {visual}
          </div>
          <div className="flex min-w-0 flex-col justify-center gap-2 bg-ochre-surface p-3 h-short:gap-1.5 h-short:py-2 sm:px-4">
            <div className="flex items-center gap-2.5">
              <PlayerBadge number={number} color={color} active />
              {heading}
            </div>
            {tags && <div className="flex flex-wrap items-center gap-1.5">{tags}</div>}
            {summary}
            {button}
          </div>
        </div>
      ) : (
        // relative: the button's hit area covers this whole top of the card.
        <div className="relative flex flex-1 flex-col rounded-[inherit]">
          {/* The player's band: the JUSTSAFE ochre surface, the number, the nickname, and the
              achievements beside it when they fit (else on the next line). */}
          <div className="flex flex-wrap items-center gap-x-3 gap-y-1 rounded-t-[inherit] border-b-2 border-ink bg-ochre-surface px-3 py-2 h-short:py-1.5 sm:px-4">
            <PlayerBadge number={number} color={color} active />
            {heading}
            {tags && <div className="flex flex-wrap items-center gap-1.5">{tags}</div>}
          </div>
          {/* The result in brief and its button share a row when the card has room. A short
              window (a laptop's): a little less air above and below. */}
          <div className="flex flex-1 flex-wrap items-center gap-x-4 gap-y-3 p-3 h-short:py-2 @lg:flex-nowrap sm:px-4">
            <div className="min-w-0 flex-1 basis-56">{summary}</div>
            {button}
          </div>
        </div>
      )}
      {open && (
        <div id={panelId} className="border-t-2 border-ink p-3 sm:p-4">
          {children()}
        </div>
      )}
    </li>
  )
}
