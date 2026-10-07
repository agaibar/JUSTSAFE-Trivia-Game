import { useEffect, useState } from 'react'
import { Check, RotateCcw, Square, Volume2 } from 'lucide-react'
import { useAccessibility } from '@/accessibility/accessibilityContext'
import { speech } from '@/accessibility/speech'
import type { SpeechRate, TextSize } from '@/accessibility/settings'
import { useSpeech } from '@/accessibility/useSpeech'
import OptionGroup, { type Option } from '@/components/accessibility/OptionGroup'
import ScreenDialog from '@/components/layout/ScreenDialog'
import { Button } from '@/components/ui/button'

// Previews use fixed sizes so each tile shows its own size, whatever is selected.
const TEXT_SIZE_OPTIONS: Option<TextSize>[] = [
  { value: 'standard', label: 'Standard', preview: <Preview size="1.125rem" /> },
  { value: 'large', label: 'Large', preview: <Preview size="1.35rem" /> },
  { value: 'extra-large', label: 'Extra large', preview: <Preview size="1.575rem" /> },
]

const ON_OFF_OPTIONS: Option<'off' | 'on'>[] = [
  { value: 'off', label: 'Off' },
  { value: 'on', label: 'On' },
]

const SPEECH_RATE_OPTIONS: Option<SpeechRate>[] = [
  { value: 'slower', label: 'Slower' },
  { value: 'normal', label: 'Normal' },
]

const SAMPLE = ['This is how questions are read aloud.', 'Option A: an example answer.']

function Preview({ size }: { size: string }) {
  return (
    <span aria-hidden="true" className="w-8 font-bold" style={{ fontSize: size, lineHeight: 1 }}>
      Aa
    </span>
  )
}

// The single Accessibility panel. Every entry point opens this same instance.
// Changes apply immediately; there is no Save step.
function AccessibilityPanel() {
  const { settings, updateSettings, resetSettings, isPanelOpen, setPanelOpen } = useAccessibility()
  const [status, setStatus] = useState('')

  const handleOpenChange = (open: boolean) => {
    setPanelOpen(open)
    if (!open) setStatus('')
  }

  return (
    <ScreenDialog
      open={isPanelOpen}
      onOpenChange={handleOpenChange}
      title="Accessibility"
      description="Changes apply straight away and are saved on this device."
    >
      <div className="flex flex-col gap-8">
        <OptionGroup
          legend="Text size"
          hint="Makes all text in the game larger."
          options={TEXT_SIZE_OPTIONS}
          value={settings.textSize}
          onChange={(textSize) => {
            setStatus('')
            updateSettings({ textSize })
          }}
        />

        <OptionGroup
          legend="High contrast"
          hint="Stronger colours and borders for easier reading."
          options={ON_OFF_OPTIONS}
          value={settings.highContrast ? 'on' : 'off'}
          onChange={(value) => {
            setStatus('')
            updateSettings({ highContrast: value === 'on' })
          }}
        />

        {/* Reset is secondary and sits in its own block, so it is not mistaken for Done. */}
        <ReadingSection
          autoRead={settings.autoReadQuestions}
          rate={settings.speechRate}
          onChange={(patch) => {
            setStatus('')
            updateSettings(patch)
          }}
        />

        <div className="flex flex-col items-start gap-3 border-t border-border pt-6">
          <p id="reset-hint" className="text-base text-muted-foreground">
            Restores all accessibility settings to their defaults.
          </p>
          <Button
            variant="outline"
            size="touch"
            aria-describedby="reset-hint"
            className="w-full sm:w-auto"
            onClick={() => {
              resetSettings()
              setStatus('Accessibility settings are back to their defaults.')
            }}
          >
            <RotateCcw aria-hidden="true" />
            Reset accessibility settings
          </Button>
          <p role="status" className="text-base text-muted-foreground">
            {status}
          </p>
        </div>

        {/* Done ends the flow; it stays in the content (not a fixed bar) so it never
            takes space from Extra large text on small phones. Back stays in the top bar. */}
        <Button
          size="touch"
          className="w-full sm:w-auto sm:min-w-48"
          onClick={() => handleOpenChange(false)}
        >
          <Check aria-hidden="true" />
          Done
        </Button>
      </div>
    </ScreenDialog>
  )
}

type ReadingSectionProps = {
  autoRead: boolean
  rate: SpeechRate
  onChange: (patch: { autoReadQuestions?: boolean; speechRate?: SpeechRate }) => void
}

// Read-aloud settings. When the device has no usable speech, the section stays and
// says so, instead of offering controls that would do nothing.
function ReadingSection({ autoRead, rate, onChange }: ReadingSectionProps) {
  const { state, speak, stop, supported } = useSpeech()
  const trying = state.speaking && state.source === 'try'

  // Closing the panel ends the sample.
  useEffect(() => () => speech.stop('try'), [])

  return (
    <section aria-labelledby="reading-title" className="flex flex-col gap-6">
      <h3 id="reading-title" className="text-xl font-bold">
        Reading aloud
      </h3>
      {supported ? (
        <>
          <OptionGroup
            legend="Read questions automatically"
            hint="Reads each new question and its answers aloud, then the feedback, your progress and, at the end, your round result. If you use a screen reader (such as NVDA, VoiceOver or TalkBack), keep this off."
            options={ON_OFF_OPTIONS}
            value={autoRead ? 'on' : 'off'}
            onChange={(value) => onChange({ autoReadQuestions: value === 'on' })}
          />
          <div className="flex flex-col items-start gap-2">
            <OptionGroup
              legend="Reading speed"
              options={SPEECH_RATE_OPTIONS}
              value={rate}
              onChange={(speechRate) => onChange({ speechRate })}
            />
            {/* Secondary: just a quick way to hear the chosen speed. */}
            <button
              type="button"
              onClick={() => (trying ? stop() : speak('try', SAMPLE))}
              className="inline-flex min-h-11 items-center gap-2 rounded-md px-1 text-base font-semibold text-primary underline underline-offset-4 hover:no-underline"
            >
              {trying ? (
                <Square aria-hidden="true" className="size-4 fill-current" />
              ) : (
                <Volume2 aria-hidden="true" className="size-5" />
              )}
              {trying ? 'Stop' : 'Try reading'}
            </button>
          </div>
        </>
      ) : (
        <p className="text-muted-foreground">Read-aloud is not available in this browser.</p>
      )}
    </section>
  )
}

export default AccessibilityPanel
