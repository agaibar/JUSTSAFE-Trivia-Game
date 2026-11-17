import { ArrowLeft, ChevronRight, DoorOpen, MonitorSmartphone, Smartphone, UserPlus } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { useFocusOnMount } from '@/hooks/useFocusOnMount'
import { COMMON_TEXT, MULTIPLAYER_TEXT } from '@/app/appText'

type MultiplayerViewProps = {
  onOneDevice: () => void
  // Multiple devices: this device creates a room (and hosts it), or joins one.
  onCreateRoom: () => void
  onJoinRoom: () => void
  onBack: () => void
}

// One level below Home: the top Back returns to Home. One device, or Multiple devices
// (create a room, or join one with its code, link or QR).
function MultiplayerView({ onOneDevice, onCreateRoom, onJoinRoom, onBack }: MultiplayerViewProps) {
  const headingRef = useFocusOnMount<HTMLHeadingElement>()

  return (
    <section aria-labelledby="multiplayer-title" className="mx-auto flex w-full max-w-4xl flex-col gap-6">
      <div className="flex flex-col items-start gap-4">
        <Button variant="outline" onClick={onBack} className="h-auto min-h-12 gap-2 px-3 text-base">
          <ArrowLeft aria-hidden="true" className="size-5" />
          {COMMON_TEXT.back}
        </Button>
        <h1
          id="multiplayer-title"
          ref={headingRef}
          tabIndex={-1}
          className="text-2xl font-bold outline-none sm:text-3xl"
        >
          {MULTIPLAYER_TEXT.title}
        </h1>
      </div>

      {/* The two ways side by side from tablets on (never stretched across a desktop). */}
      <ul className="grid gap-3 md:grid-cols-2">
        <li className="flex">
          <button
            type="button"
            onClick={onOneDevice}
            className="flex h-full w-full items-start gap-3 rounded-xl border-2 border-primary bg-card p-4 text-left hover:bg-primary/5 focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-ring"
          >
            <Smartphone aria-hidden="true" className="mt-0.5 size-6 shrink-0 text-primary" />
            <span className="flex min-w-0 flex-1 flex-col gap-1">
              <span className="text-lg font-semibold">{MULTIPLAYER_TEXT.oneDevice}</span>
              <span>{MULTIPLAYER_TEXT.oneDeviceHint}</span>
            </span>
            <ChevronRight aria-hidden="true" className="mt-0.5 size-6 shrink-0 text-primary" />
          </button>
        </li>
        <li className="flex flex-col gap-3 rounded-xl border-2 border-primary bg-card p-4">
          <div className="flex items-start gap-3">
            <MonitorSmartphone aria-hidden="true" className="mt-0.5 size-6 shrink-0 text-primary" />
            <div className="flex min-w-0 flex-col gap-1">
              <h2 className="text-lg font-semibold">{MULTIPLAYER_TEXT.multipleDevices}</h2>
              <p>{MULTIPLAYER_TEXT.multipleDevicesHint}</p>
            </div>
          </div>
          <div className="flex flex-wrap gap-2">
            <Button size="touch" className="flex-1 basis-44 gap-2" onClick={onCreateRoom}>
              <DoorOpen aria-hidden="true" className="size-5" />
              {MULTIPLAYER_TEXT.createRoom}
            </Button>
            <Button size="touch" variant="outline" className="flex-1 basis-44 gap-2" onClick={onJoinRoom}>
              <UserPlus aria-hidden="true" className="size-5" />
              {MULTIPLAYER_TEXT.joinRoom}
            </Button>
          </div>
        </li>
      </ul>
    </section>
  )
}

export default MultiplayerView
