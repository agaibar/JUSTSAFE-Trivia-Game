import { useState, useSyncExternalStore } from 'react'
import { RefreshCw, X } from 'lucide-react'
import { UPDATE_TEXT } from '@/app/appText'
import { Button } from '@/components/ui/button'
import { updateStore } from '@/pwa/serviceWorker'

// A new version of the app is ready: a discreet note at the bottom of the screen (a polite
// status, as SaveNotice), shown only where App allows it — never during a game or in a
// room. Update reloads the app with the new version; Later hides the note until the app
// is opened again (the new version then starts by itself).
function UpdateNotice() {
  const updateReady = useSyncExternalStore(updateStore.subscribe, updateStore.getSnapshot)
  const [dismissed, setDismissed] = useState(false)
  if (!updateReady || dismissed) return null
  return (
    <div
      role="status"
      className="fixed inset-x-3 bottom-3 z-30 mx-auto flex max-w-lg flex-wrap items-center gap-x-3 gap-y-2 rounded-2xl border-2 border-border bg-card px-4 py-3 text-card-foreground shadow-lg sm:bottom-5"
    >
      <RefreshCw aria-hidden="true" className="size-5 shrink-0 text-muted-foreground" />
      <p className="min-w-0 flex-1 font-semibold">{UPDATE_TEXT.ready}</p>
      <div className="flex gap-2">
        <Button className="min-h-11 px-3 text-base" onClick={updateStore.applyUpdate}>
          {UPDATE_TEXT.update}
        </Button>
        <Button variant="ghost" className="min-h-11 min-w-11 px-2" onClick={() => setDismissed(true)}>
          <X aria-hidden="true" className="size-5" />
          <span className="sr-only">{UPDATE_TEXT.later}</span>
        </Button>
      </div>
    </div>
  )
}

export default UpdateNotice
