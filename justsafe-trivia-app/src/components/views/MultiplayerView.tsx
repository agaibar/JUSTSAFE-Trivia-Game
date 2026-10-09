import { ArrowLeft, MonitorSmartphone, Smartphone } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { useFocusOnMount } from '@/hooks/useFocusOnMount'

type MultiplayerViewProps = {
  onBack: () => void
}

// Shows where Multiplayer is going, without implementing it. One level below Home: the
// top Back returns to Home. The options are plain labelled items (not controls), so
// nothing looks clickable that does nothing.
const OPTIONS = [
  {
    icon: Smartphone,
    title: 'One device',
    text: 'Several players or teams share one screen.',
  },
  {
    icon: MonitorSmartphone,
    title: 'Multiple devices',
    text: 'Players join from their own phone, tablet or computer.',
  },
]

function MultiplayerView({ onBack }: MultiplayerViewProps) {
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
        <p className="text-muted-foreground">Playing together is not available yet.</p>
      </div>

      <ul className="flex flex-col gap-3">
        {OPTIONS.map(({ icon: Icon, title, text }) => (
          <li
            key={title}
            className="flex items-start gap-3 rounded-xl border-2 border-dashed border-input bg-muted p-4 text-muted-foreground"
          >
            <Icon aria-hidden="true" className="mt-0.5 size-6 shrink-0" />
            <div className="flex min-w-0 flex-col gap-1">
              <p className="flex flex-wrap items-baseline gap-x-2">
                <span className="text-lg font-semibold text-foreground">{title}</span>
                <span className="font-semibold">Coming soon</span>
              </p>
              <p>{text}</p>
            </div>
          </li>
        ))}
      </ul>
    </section>
  )
}

export default MultiplayerView
