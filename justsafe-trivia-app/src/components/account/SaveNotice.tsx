import { CloudOff, X } from 'lucide-react'
import { DISMISS, GAME_NOT_SAVED, TRY_AGAIN_BUTTON } from '@/account/accountText'
import { Button } from '@/components/ui/button'

type SaveNoticeProps = { onRetry: () => void; onDismiss: () => void }

// A finished game could not be saved to the account: a discreet note at the bottom of the
// screen (a polite status, not an alert). The result itself is untouched and playable.
function SaveNotice({ onRetry, onDismiss }: SaveNoticeProps) {
  return (
    <div
      role="status"
      className="fixed inset-x-3 bottom-3 z-30 mx-auto flex max-w-lg flex-wrap items-center gap-x-3 gap-y-2 rounded-2xl border-2 border-border bg-card px-4 py-3 text-card-foreground shadow-lg sm:bottom-5"
    >
      <CloudOff aria-hidden="true" className="size-5 shrink-0 text-muted-foreground" />
      <p className="min-w-0 flex-1 font-semibold">{GAME_NOT_SAVED}</p>
      <div className="flex gap-2">
        <Button variant="outline" className="min-h-11 px-3 text-base" onClick={onRetry}>
          {TRY_AGAIN_BUTTON}
        </Button>
        <Button variant="ghost" className="min-h-11 min-w-11 px-2" onClick={onDismiss}>
          <X aria-hidden="true" className="size-5" />
          <span className="sr-only">{DISMISS}</span>
        </Button>
      </div>
    </div>
  )
}

export default SaveNotice
