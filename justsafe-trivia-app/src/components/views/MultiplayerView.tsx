import { ArrowLeft, ChevronRight, DoorOpen, MonitorSmartphone, Smartphone, UserPlus } from 'lucide-react'
import { MultipleDevicesArt, OneDeviceArt } from '@/components/multiplayer/MultiplayerArt'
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

// The picture of each way to play, above its words: on the ochre surface, a clear ink line
// below it (as the pre-game screen's band). A little lower on a short window.
const ART_BAND = 'flex h-32 sm:h-36 items-center justify-center border-b-2 border-ink bg-ochre-surface px-4 py-3 h-short:h-24'

// One level below Home: the top Back returns to Home. One device, or Multiple devices
// (create a room, or join one with its code, link or QR).
function MultiplayerView({ onOneDevice, onCreateRoom, onJoinRoom, onBack }: MultiplayerViewProps) {
  const headingRef = useFocusOnMount<HTMLHeadingElement>()

  return (
    <section aria-labelledby="multiplayer-title" className="mx-auto flex w-full max-w-4xl flex-col gap-6 max-lg:gap-4">
      {/* Phones and tablets (mobile review, 2026-11-24): Back on the title's row. */}
      <div className="flex flex-col items-start gap-4 max-lg:flex-row max-lg:items-center max-lg:gap-3">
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

      {/* The two ways side by side from tablets on (never stretched across a desktop), as
          the game's cards (2026-11-24): an ink outline with its hard shadow, and above the
          words a picture of the way to play (MultiplayerArt), in the game's own drawing. */}
      <ul className="grid gap-5 max-lg:gap-3 md:grid-cols-2 md:gap-6">
        <li className="flex">
          <button
            type="button"
            onClick={onOneDevice}
            className="card-game group flex h-full w-full flex-col overflow-hidden text-left transition-transform hover:-translate-y-0.5 focus-visible:outline-3 focus-visible:outline-offset-4 focus-visible:outline-ring motion-reduce:transition-none"
          >
            <span className={ART_BAND}>
              <OneDeviceArt />
            </span>
            <span className="flex flex-1 items-start gap-3 p-4 group-hover:bg-primary/5">
              <Smartphone aria-hidden="true" className="mt-0.5 size-6 shrink-0 text-primary" />
              <span className="flex min-w-0 flex-1 flex-col gap-1">
                <span className="text-lg font-semibold">{MULTIPLAYER_TEXT.oneDevice}</span>
                <span>{MULTIPLAYER_TEXT.oneDeviceHint}</span>
              </span>
              <ChevronRight
                aria-hidden="true"
                className="mt-0.5 size-6 shrink-0 text-primary transition-transform group-hover:translate-x-0.5 motion-reduce:transition-none"
              />
            </span>
          </button>
        </li>
        <li className="card-game flex flex-col overflow-hidden">
          <div aria-hidden="true" className={ART_BAND}>
            <MultipleDevicesArt />
          </div>
          <div className="flex flex-1 flex-col gap-3 p-4">
            <div className="flex items-start gap-3">
              <MonitorSmartphone aria-hidden="true" className="mt-0.5 size-6 shrink-0 text-primary" />
              <div className="flex min-w-0 flex-col gap-1">
                <h2 className="text-lg font-semibold">{MULTIPLAYER_TEXT.multipleDevices}</h2>
                <p>{MULTIPLAYER_TEXT.multipleDevicesHint}</p>
              </div>
            </div>
            <div className="mt-auto flex flex-wrap gap-2">
              <Button size="touch" className="flex-1 basis-44 gap-2" onClick={onCreateRoom}>
                <DoorOpen aria-hidden="true" className="size-5" />
                {MULTIPLAYER_TEXT.createRoom}
              </Button>
              <Button size="touch" variant="outline" className="flex-1 basis-44 gap-2" onClick={onJoinRoom}>
                <UserPlus aria-hidden="true" className="size-5" />
                {MULTIPLAYER_TEXT.joinRoom}
              </Button>
            </div>
          </div>
        </li>
      </ul>
    </section>
  )
}

export default MultiplayerView
