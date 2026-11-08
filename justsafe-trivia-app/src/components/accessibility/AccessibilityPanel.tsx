import { useEffect, useState } from 'react'
import { Rabbit, RotateCcw, Square, Turtle, Volume2 } from 'lucide-react'
import { useAccessibility } from '@/accessibility/accessibilityContext'
import { speech } from '@/accessibility/speech'
import type { SpeechRate, TextSize } from '@/accessibility/settings'
import { useSpeech } from '@/accessibility/useSpeech'
import OptionGroup, { type Option } from '@/components/accessibility/OptionGroup'
import StepSlider, { type SliderStep } from '@/components/accessibility/StepSlider'
import ScreenDialog from '@/components/layout/ScreenDialog'
import { Button } from '@/components/ui/button'
import { FEEDBACK_AUTO_ADVANCE_SECONDS } from '@/core/feedbackTiming'

const TEXT_SIZE_STEPS: SliderStep<TextSize>[] = [
  { value: 'standard', label: 'Standard' },
  { value: 'large', label: 'Large' },
  { value: 'extra-large', label: 'Extra large' },
]

const ON_OFF_OPTIONS: Option<'off' | 'on'>[] = [
  { value: 'off', label: 'Off' },
  { value: 'on', label: 'On' },
]

// Rates from speech.ts (rateFor): 0.75×, 1×, 1.25×, 1.5×.
const SPEECH_RATE_STEPS: SliderStep<SpeechRate>[] = [
  { value: 'slow', label: '0.75× Slow', mark: '0.75×' },
  { value: 'normal', label: '1× Normal', mark: '1×' },
  { value: 'fast', label: '1.25× Fast', mark: '1.25×' },
  { value: 'faster', label: '1.5× Faster', mark: '1.5×' },
]

const SAMPLE = ['This is how questions are read aloud.', 'Option A: an example answer.']

// The ends of the text-size slider: a small and a large letter, at fixed sizes.
function Letter({ size }: { size: string }) {
  return (
    <span className="font-bold" style={{ fontSize: size, lineHeight: 1 }}>
      A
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
      done
    >
      <div className="flex flex-col gap-8">
        <StepSlider
          label="Text size"
          hint="Makes all text in the game larger."
          steps={TEXT_SIZE_STEPS}
          value={settings.textSize}
          onChange={(textSize) => {
            setStatus('')
            updateSettings({ textSize })
          }}
          start={<Letter size="1rem" />}
          end={<Letter size="1.75rem" />}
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

        <ReadingSection
          autoRead={settings.autoReadQuestions}
          rate={settings.speechRate}
          onChange={(patch) => {
            setStatus('')
            updateSettings(patch)
          }}
        />

        <section aria-labelledby="pace-title" className="flex flex-col gap-6">
          <h3 id="pace-title" className="text-xl font-bold">
            Sounds and pace
          </h3>
          <OptionGroup
            legend="Game sounds"
            hint="Short sounds for the die, your answers, rewards and the end of the game. Everything they mark is also shown on screen."
            options={ON_OFF_OPTIONS}
            value={settings.gameSounds ? 'on' : 'off'}
            onChange={(value) => {
              setStatus('')
              updateSettings({ gameSounds: value === 'on' })
            }}
          />
          <OptionGroup
            legend="Continue automatically after answers"
            hint={`After the explanation of each answer, the game goes on by itself after ${FEEDBACK_AUTO_ADVANCE_SECONDS} seconds (after reading aloud has finished). You can always continue sooner or stay. Games on several devices follow the room.`}
            options={ON_OFF_OPTIONS}
            value={settings.autoContinue ? 'on' : 'off'}
            onChange={(value) => {
              setStatus('')
              updateSettings({ autoContinue: value === 'on' })
            }}
          />
        </section>

        {/* Reset is secondary and sits in its own block, so it is not mistaken for Done. */}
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
            hint="Reads each new question and its answers aloud; after you confirm an answer, the result, what to learn and your Resilience Kit; and at the end, your round result. If you use a screen reader (such as NVDA, VoiceOver or TalkBack), keep this off."
            options={ON_OFF_OPTIONS}
            value={autoRead ? 'on' : 'off'}
            onChange={(value) => onChange({ autoReadQuestions: value === 'on' })}
          />
          <div className="flex flex-col items-start gap-2">
            <div className="w-full">
              <StepSlider
                label="Voice speed"
                hint="How fast questions and feedback are read aloud."
                steps={SPEECH_RATE_STEPS}
                value={rate}
                onChange={(speechRate) => onChange({ speechRate })}
                start={<Turtle className="size-6" />}
                end={<Rabbit className="size-6" />}
              />
            </div>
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
