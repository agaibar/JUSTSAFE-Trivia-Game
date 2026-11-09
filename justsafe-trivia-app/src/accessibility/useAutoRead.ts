import { useEffect, useRef, useState } from 'react'
import { useAccessibility } from '@/accessibility/accessibilityContext'
import { rateFor, speech } from '@/accessibility/speech'
import { useSpeech } from '@/accessibility/useSpeech'

// Automatic reading of a screen's educational content (question, learning state, result).
// - Reads once when the screen appears; never on re-render.
// - The setting is captured when the screen appears, so switching it on takes effect
//   from the next screen.
// - Starts on the next tick (after focus has moved), so React's development
//   double-mount still reads once; leaving the screen stops its reading.
// - When the last dialog (menu, Accessibility) closes, the automatic-reading setting at
//   that moment decides: on = read this screen again from the beginning, at the
//   current speed; off = stay silent. Settings toggled meanwhile don't matter.
// `delayMs`: wait a moment before reading (e.g. after a short game sound).
// `initial: false`: no reading when the screen appears (something else is read over it, e.g.
// the end-of-game celebration); it is still read again when the last dialog closes.
export function useAutoRead(source: string, chunks: string[], delayMs = 0, { initial = true } = {}) {
  const { speak } = useSpeech()
  const { settings } = useAccessibility()
  const [enabled] = useState(settings.autoReadQuestions)
  const latest = useRef({ settings, chunks })

  useEffect(() => {
    latest.current = { settings, chunks }
  })

  useEffect(
    () =>
      speech.onResume(() => {
        const { settings: now, chunks: text } = latest.current
        if (now.autoReadQuestions) speech.speak(source, text, { rate: rateFor(now.speechRate), automatic: true })
      }),
    [source],
  )

  useEffect(() => {
    if (!enabled || !initial) return
    const timer = setTimeout(() => speak(source, chunks, true), delayMs)
    return () => {
      clearTimeout(timer)
      speech.stop(source)
    }
    // Empty on purpose: listing speak (changes with reading speed) or chunks (new
    // array each render) would re-read the content on re-renders.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])
}
