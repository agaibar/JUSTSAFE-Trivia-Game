import { ArrowLeft, ChevronRight, MonitorSmartphone, Smartphone } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { useFocusOnMount } from '@/hooks/useFocusOnMount'

type MultiplayerViewProps = {
  onOneDevice: () => void
  onBack: () => void
}

// One level below Home: the top Back returns to Home. One device is available;
// Multiple devices is shown as a plain labelled item (not a control), so nothing looks
// clickable that does nothing.
function MultiplayerView({ onOneDevice, onBack }: MultiplayerViewProps) {
  const headingRef = useFocusOnMount<HTMLHeadingElement>()

  return (
    <section aria-labelledby="multiplayer-title" className="flex flex-col gap-6">
      <div className="flex flex-col items-start gap-4">
        <Button variant="outline" onClick={onBack} className="h-auto min-h-12 gap-2 px-3 text-base">
          <ArrowLeft aria-hidden="true" className="size-5" />
          Back
        </Button>
        <h1
          id="multiplayer-title"
          ref={headingRef}
          tabIndex={-1}
          className="text-2xl font-bold outline-none sm:text-3xl"
        >
          Multiplayer
        </h1>
      </div>

      <ul className="flex flex-col gap-3">
        <li>
          <button
            type="button"
            onClick={onOneDevice}
            className="flex w-full items-start gap-3 rounded-xl border-2 border-primary bg-card p-4 text-left hover:bg-primary/5 focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-ring"
          >
            <Smartphone aria-hidden="true" className="mt-0.5 size-6 shrink-0 text-primary" />
            <span className="flex min-w-0 flex-1 flex-col gap-1">
              <span className="text-lg font-semibold">One device</span>
              <span>2–4 players take turns on this device.</span>
            </span>
            <ChevronRight aria-hidden="true" className="mt-0.5 size-6 shrink-0 text-primary" />
          </button>
        </li>
        <li className="flex items-start gap-3 rounded-xl border-2 border-dashed border-input bg-muted p-4 text-muted-foreground">
          <MonitorSmartphone aria-hidden="true" className="mt-0.5 size-6 shrink-0" />
          <div className="flex min-w-0 flex-col gap-1">
            <p className="flex flex-wrap items-baseline gap-x-2">
              <span className="text-lg font-semibold text-foreground">Multiple devices</span>
              <span className="font-semibold">Coming soon</span>
            </p>
            <p>Players join from their own phone, tablet or computer.</p>
          </div>
        </li>
      </ul>
    </section>
  )
}

export default MultiplayerView
