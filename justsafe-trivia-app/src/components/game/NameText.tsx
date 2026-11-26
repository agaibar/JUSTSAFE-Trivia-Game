import { cn } from '@/lib/utils'

type NameTextProps = {
  // The whole sentence, e.g. "Waiting for Ana to answer…"; read whole.
  text: string
  // The player's name inside it: the part that gives way.
  name: string
  className?: string
}

// A message with a player's name (2026-11-25: waiting, turn, choice…), always one line: the
// name gives way ("Luis Alejandro Fer…") while the words around it stay whole, so "Ana" and
// the longest name allowed take the same height and never push what follows down. The
// whole sentence is in its tooltip, and read whole.
function NameText({ text, name, className }: NameTextProps) {
  const at = name ? text.indexOf(name) : -1
  return (
    <span title={text} className={cn('flex max-w-full min-w-0 items-baseline whitespace-pre', className)}>
      {at < 0 ? (
        <span className="min-w-0 truncate">{text}</span>
      ) : (
        <>
          {at > 0 && <span className="shrink-0">{text.slice(0, at)}</span>}
          <span className="min-w-0 truncate">{name}</span>
          {at + name.length < text.length && <span className="shrink-0">{text.slice(at + name.length)}</span>}
        </>
      )}
    </span>
  )
}

export default NameText
