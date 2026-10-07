import { useRef } from 'react'

// Radix only returns focus to its own Trigger. Our dialogs are opened from several
// places (header, Welcome link, game menu), so remember whichever element had focus
// when the dialog opened and return to it on close — if it still exists (after
// "Leave round" the Menu button is gone and the new screen manages focus itself).
export function useDialogReturnFocus() {
  const openerRef = useRef<HTMLElement | null>(null)
  return {
    onOpenAutoFocus: () => {
      openerRef.current = document.activeElement as HTMLElement | null
    },
    onCloseAutoFocus: (event: Event) => {
      event.preventDefault()
      if (openerRef.current?.isConnected) openerRef.current.focus()
    },
  }
}
