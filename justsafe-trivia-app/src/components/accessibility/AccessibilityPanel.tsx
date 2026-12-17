import { useEffect, useState } from 'react'
import { Rabbit, RotateCcw, Square, Turtle, Volume2 } from 'lucide-react'
import { useAccessibility } from '@/accessibility/accessibilityContext'
import {
  ACCESSIBILITY_TEXT as T,
  autoContinueHint,
  rollAutoContinueHint,
  SPEECH_RATE_LABELS,
  SPEECH_SAMPLE,
  TEXT_SIZE_LABELS,
} from '@/accessibility/accessibilityText'
import { speech } from '@/accessibility/speech'
import type { SpeechRate, TextSize } from '@/accessibility/settings'
import { useSpeech } from '@/accessibility/useSpeech'
import OptionGroup, { type Option } from '@/components/accessibility/OptionGroup'
import StepSlider, { type SliderStep } from '@/components/accessibility/StepSlider'
import ScreenDialog from '@/components/layout/ScreenDialog'
import { Button } from '@/components/ui/button'
import {
  FEEDBACK_AUTO_ADVANCE_ENABLED,
  FEEDBACK_AUTO_ADVANCE_SECONDS,
  ROLL_AUTO_CONTINUE_SECONDS,
} from '@/core/feedbackTiming'

const TEXT_SIZE_STEPS: SliderStep<TextSize>[] = (['standard', 'large', 'extra-large'] as const).map((value) => ({
  value,
  label: TEXT_SIZE_LABELS[value],
}))

const ON_OFF_OPTIONS: Option<'off' | 'on'>[] = [
  { value: 'off', label: T.off },
  { value: 'on', label: T.on },
]

// Rates from speech.ts (rateFor): 0.75×, 1×, 1.25×, 1.5×.
const SPEECH_RATE_STEPS: SliderStep<SpeechRate>[] = (['slow', 'normal', 'fast', 'faster'] as const).map((value) => ({
  value,
  ...SPEECH_RATE_LABELS[value],
}))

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
      title={T.title}
      description={T.description}
      done
    >
      <div className="flex flex-col gap-8">
        <StepSlider
          label={T.textSize}
          hint={T.textSizeHint}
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
          legend={T.highContrast}
          hint={T.highContrastHint}
          options={ON_OFF_OPTIONS}
          value={settings.highContrast ? 'on' : 'off'}
          onChange={(value) => {
            setStatus('')
            updateSettings({ highContrast: value === 'on' })
          }}
        />

        <OptionGroup
          legend={T.simpleControls}
          hint={T.simpleControlsHint}
          options={[
            { value: 'sliders', label: T.sliders },
            { value: 'buttons', label: T.buttons },
          ]}
          value={settings.simpleControls ? 'buttons' : 'sliders'}
          onChange={(value) => {
            setStatus('')
            updateSettings({ simpleControls: value === 'buttons' })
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
            {T.soundsAndPace}
          </h3>
          <OptionGroup
            legend={T.gameSounds}
            hint={T.gameSoundsHint}
            options={ON_OFF_OPTIONS}
            value={settings.gameSounds ? 'on' : 'off'}
            onChange={(value) => {
              setStatus('')
              updateSettings({ gameSounds: value === 'on' })
            }}
          />
          <OptionGroup
            legend={T.rollAutoContinue}
            hint={rollAutoContinueHint(ROLL_AUTO_CONTINUE_SECONDS)}
            options={ON_OFF_OPTIONS}
            value={settings.rollAutoContinue ? 'on' : 'off'}
            onChange={(value) => {
              setStatus('')
              updateSettings({ rollAutoContinue: value === 'on' })
            }}
          />
          {/* Only while the automatic continue exists (switched off for the MVP). */}
          {FEEDBACK_AUTO_ADVANCE_ENABLED && (
            <OptionGroup
              legend={T.autoContinue}
              hint={autoContinueHint(FEEDBACK_AUTO_ADVANCE_SECONDS)}
              options={ON_OFF_OPTIONS}
              value={settings.autoContinue ? 'on' : 'off'}
              onChange={(value) => {
                setStatus('')
                updateSettings({ autoContinue: value === 'on' })
              }}
            />
          )}
        </section>

        {/* Reset is secondary and sits in its own block, so it is not mistaken for Done. */}
        <div className="flex flex-col items-start gap-3 border-t border-border pt-6">
          <p id="reset-hint" className="text-base text-muted-foreground">
            {T.resetHint}
          </p>
          <Button
            variant="outline"
            size="touch"
            aria-describedby="reset-hint"
            className="w-full sm:w-auto"
            onClick={() => {
              resetSettings()
              setStatus(T.resetDone)
            }}
          >
            <RotateCcw aria-hidden="true" />
            {T.reset}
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
        {T.readingAloud}
      </h3>
      {supported ? (
        <>
          <OptionGroup
            legend={T.autoRead}
            hint={T.autoReadHint}
            options={ON_OFF_OPTIONS}
            value={autoRead ? 'on' : 'off'}
            onChange={(value) => onChange({ autoReadQuestions: value === 'on' })}
          />
          <div className="flex flex-col items-start gap-2">
            <div className="w-full">
              <StepSlider
                label={T.voiceSpeed}
                hint={T.voiceSpeedHint}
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
              onClick={() => (trying ? stop() : speak('try', SPEECH_SAMPLE))}
              className="inline-flex min-h-11 items-center gap-2 rounded-md px-1 text-base font-semibold text-primary underline underline-offset-4 hover:no-underline"
            >
              {trying ? (
                <Square aria-hidden="true" className="size-4 fill-current" />
              ) : (
                <Volume2 aria-hidden="true" className="size-5" />
              )}
              {trying ? T.stopReading : T.tryReading}
            </button>
          </div>
        </>
      ) : (
        <p className="text-muted-foreground">{T.readingUnavailable}</p>
      )}
    </section>
  )
}

export default AccessibilityPanel
