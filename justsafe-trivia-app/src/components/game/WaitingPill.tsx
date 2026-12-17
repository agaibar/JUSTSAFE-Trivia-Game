import { Hourglass } from 'lucide-react'
import NameText from '@/components/game/NameText'
import { cn } from '@/lib/utils'

type WaitingPillProps = {
  // The whole message, e.g. "Waiting for Ana…" (read whole, and whole in its tooltip).
  text: string
  // The player's name inside it: the part that gives way on a narrow screen.
  name: string
  size?: 'md' | 'lg'
  // Inside a heading (the die's screen): a span.
  as?: 'p' | 'span'
  className?: string
}

// "Waiting for Ana…" everywhere in the game (2026-12-16): one compact pill — a clear
// hourglass on a small gold disc, the message on one line (a long name gives way, "…"),
// and its three dots softly animated (still with reduced motion). The hourglass and the
// words say it; the gold is a small accent, never colour alone.
function WaitingPill({ text, name, size = 'md', as: Tag = 'p', className }: WaitingPillProps) {
  // The dots are drawn (animated): the words keep the sentence without its own "…".
  const words = text.replace(/…$/, '')
  return (
    <Tag
      // The whole message in its tooltip (a long name gives way on screen).
      title={text}
      className={cn(
        'waiting-pill inline-flex max-w-full min-w-0 items-center gap-2 rounded-full border-2 border-reward-border bg-card py-1 pr-4 pl-1 font-semibold text-foreground shadow-[0_2px_0_var(--reward-border)]',
        size === 'lg' ? 'text-lg sm:text-xl lg:text-2xl' : 'text-lg max-sm:text-base',
        className,
      )}
    >
      <span
        aria-hidden="true"
        className={cn(
          'waiting-pill-glass grid shrink-0 place-items-center rounded-full bg-reward text-foreground',
          size === 'lg' ? 'size-8 sm:size-9 lg:size-10' : 'size-8 max-sm:size-7',
        )}
      >
        <Hourglass className={size === 'lg' ? 'size-5 lg:size-6' : 'size-[1.1rem]'} strokeWidth={2.5} />
      </span>
      <span className="sr-only">{text}</span>
      <span aria-hidden="true" className="flex min-w-0 items-baseline">
        {/* A long name gives way early ("Waiting for Adriansss…", 2026-12-17). */}
        <NameText text={words} name={name} className="[&_.truncate]:max-w-[9rem]" />
        <span className="waiting-dots shrink-0">
          <span>.</span>
          <span>.</span>
          <span>.</span>
        </span>
      </span>
    </Tag>
  )
}

export default WaitingPill
