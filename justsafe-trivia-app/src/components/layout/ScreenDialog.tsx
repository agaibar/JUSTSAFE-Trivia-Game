import { useRef, type ReactNode } from 'react'
import { ArrowLeft } from 'lucide-react'
import { Dialog } from 'radix-ui'
import { Button } from '@/components/ui/button'

type ScreenDialogProps = {
  open: boolean
  onOpenChange: (open: boolean) => void
  title: string
  description?: string
  children: ReactNode
}

// Page-like modal for panels the player reads or configures (Accessibility, later
// How to play and About). Full screen on phones, a centred panel on larger screens.
// Radix handles the focus trap, Escape, and returning focus to the opener; the game
// underneath keeps its state, so no router is needed.
function ScreenDialog({ open, onOpenChange, title, description, children }: ScreenDialogProps) {
  // Radix only restores focus to its own Trigger; this panel has several openers
  // (header, Welcome link, game menu), so remember whichever one was used.
  const openerRef = useRef<HTMLElement | null>(null)

  return (
    <Dialog.Root open={open} onOpenChange={onOpenChange}>
      <Dialog.Portal>
        <Dialog.Overlay className="fixed inset-0 z-40 bg-foreground/60" />
        <Dialog.Content
          // Without a description, opt out explicitly (Radix otherwise warns).
          {...(description ? {} : { 'aria-describedby': undefined })}
          onOpenAutoFocus={() => {
            openerRef.current = document.activeElement as HTMLElement | null
          }}
          onCloseAutoFocus={(event) => {
            event.preventDefault()
            openerRef.current?.focus()
          }}
          className="fixed inset-0 z-50 flex flex-col bg-background text-foreground outline-none sm:inset-auto sm:top-1/2 sm:left-1/2 sm:max-h-[85svh] sm:w-[calc(100%-2rem)] sm:max-w-2xl sm:-translate-x-1/2 sm:-translate-y-1/2 sm:overflow-hidden sm:rounded-2xl sm:border sm:border-border sm:shadow-xl"
        >
          <div className="flex min-h-16 shrink-0 items-center gap-3 border-b border-border bg-card px-4 sm:px-6">
            <Dialog.Close asChild>
              <Button variant="outline" className="h-12 gap-2 px-3 text-[1rem] font-semibold">
                <ArrowLeft aria-hidden="true" className="size-5" />
                Back
              </Button>
            </Dialog.Close>
            <Dialog.Title className="min-w-0 text-[1.25rem] leading-tight font-bold">
              {title}
            </Dialog.Title>
          </div>
          <div className="flex-1 overflow-y-auto px-4 py-6 sm:px-6">
            {description && (
              <Dialog.Description className="mb-6 text-muted-foreground">
                {description}
              </Dialog.Description>
            )}
            {children}
          </div>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  )
}

export default ScreenDialog
