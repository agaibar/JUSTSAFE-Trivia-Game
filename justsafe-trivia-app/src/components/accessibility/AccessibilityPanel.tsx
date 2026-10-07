import { useState } from 'react'
import { Check, RotateCcw } from 'lucide-react'
import { useAccessibility } from '@/accessibility/accessibilityContext'
import type { TextSize } from '@/accessibility/settings'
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
        <div className="flex flex-col items-start gap-3 border-t border-border pt-6">
          <p id="reset-hint" className="text-base text-muted-foreground">
            Restores the default text size and contrast.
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

export default AccessibilityPanel
