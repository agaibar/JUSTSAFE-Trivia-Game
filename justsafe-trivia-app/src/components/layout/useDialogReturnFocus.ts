import { useRef } from 'react'

// Radix only returns focus to its own Trigger. Our dialogs are opened from several
// places (header, start-screen link, menus), so remember whichever element had focus
// when the dialog opened and return to it on close — unless it no longer exists or
// the new screen has already moved focus (e.g. after "Leave round" the start screen
// focuses its heading).
export function useDialogReturnFocus() {
  const openerRef = useRef<HTMLElement | null>(null)
  return {
    onOpenAutoFocus: () => {
      openerRef.current = document.activeElement as HTMLElement | null
    },
    onCloseAutoFocus: (event: Event) => {
      event.preventDefault()
      const current = document.activeElement
      const focusMovedElsewhere =
        current && current !== document.body && !current.closest('[role=dialog]')
      if (!focusMovedElsewhere && openerRef.current?.isConnected) openerRef.current.focus()
    },
  }
}
