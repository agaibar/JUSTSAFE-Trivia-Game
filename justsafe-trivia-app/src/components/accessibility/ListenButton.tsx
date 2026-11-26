import { useEffect } from 'react'
import { Square, Volume2 } from 'lucide-react'
import { speech } from '@/accessibility/speech'
import { useSpeech } from '@/accessibility/useSpeech'
import { Button } from '@/components/ui/button'

type ListenButtonProps = {
  // Identifies this reading in the shared controller (e.g. 'question').
  source: string
  chunks: string[]
  // Completes the accessible name: "Listen to the question".
  what: string
  // Built into a header or a card's top row (phones and tablets, mobile review 2026-11-24):
  // a 44px target instead of 48px, so the row it sits in keeps its height. Same word, same
  // icon, same name.
  compact?: boolean
}

// One toggle: "Listen" always starts from the beginning; while this content is being
// read (manually or automatically) it shows "Stop". Not rendered without speech support.
function ListenButton({ source, chunks, what, compact = false }: ListenButtonProps) {
  const { state, speak, stop, supported } = useSpeech()
  const reading = state.speaking && state.source === source

  // Leaving the screen (e.g. answering) stops this reading.
  useEffect(() => () => speech.stop(source), [source])

  if (!supported) return null

  return (
    <Button
      variant="outline"
      onClick={() => (reading ? stop() : speak(source, chunks))}
      className={
        compact
          ? 'h-auto min-h-11 gap-1.5 px-2.5 py-0.5 text-base font-semibold'
          : 'h-auto min-h-12 gap-2 px-3 py-1 text-base font-semibold'
      }
    >
      {reading ? (
        <Square aria-hidden="true" className="size-5 fill-current" />
      ) : (
        <Volume2 aria-hidden="true" className="size-5" />
      )}
      {/* Visible word first, so the accessible name contains the visible label. */}
      {reading ? (
        <span>
          Stop<span className="sr-only"> reading</span>
        </span>
      ) : (
        <span>
          Listen<span className="sr-only"> to {what}</span>
        </span>
      )}
    </Button>
  )
}

export default ListenButton
