import type { ReactNode } from 'react'
import { ArrowLeft, Check } from 'lucide-react'
import { Dialog } from 'radix-ui'
import { useDialogReturnFocus } from '@/components/layout/useDialogReturnFocus'
import { Button } from '@/components/ui/button'
import { COMMON_TEXT } from '@/app/appText'

type ScreenDialogProps = {
  open: boolean
  onOpenChange: (open: boolean) => void
  title: string
  description?: string
  // Adds the shared "Done" action at the end of the content (Back stays in the top bar).
  done?: boolean
  // A step inside the dialog (e.g. the Privacy Notice within Create account): Back and
  // Escape return from it instead of closing the dialog, and Back says where to
  // (`backLabel`, e.g. "Back to create account").
  onBack?: () => void
  backLabel?: string
  children: ReactNode
}

// Page-like modal for panels the player reads or configures (Accessibility, later
// How to play and About). Full screen on phones, a centred panel on larger screens.
// Radix handles the focus trap, Escape, and returning focus to the opener; the game
// underneath keeps its state, so no router is needed.
function ScreenDialog({ open, onOpenChange, title, description, done, onBack, backLabel, children }: ScreenDialogProps) {
  const returnFocus = useDialogReturnFocus()

  return (
    <Dialog.Root open={open} onOpenChange={onOpenChange}>
      <Dialog.Portal>
        <Dialog.Overlay className="fixed inset-0 z-40 bg-foreground/60" />
        <Dialog.Content
          // Without a description, opt out explicitly (Radix otherwise warns).
          {...(description ? {} : { 'aria-describedby': undefined })}
          {...returnFocus}
          onEscapeKeyDown={
            onBack
              ? (event) => {
                  event.preventDefault()
                  onBack()
                }
              : undefined
          }
          className="fixed inset-0 z-50 flex flex-col bg-background text-foreground outline-none sm:inset-auto sm:top-1/2 sm:left-1/2 sm:max-h-[85svh] sm:w-[calc(100%-2rem)] sm:max-w-2xl sm:-translate-x-1/2 sm:-translate-y-1/2 sm:overflow-hidden sm:rounded-2xl sm:border sm:border-border sm:shadow-xl"
        >
          <div className="flex min-h-16 shrink-0 items-center gap-3 border-b border-border bg-card px-4 sm:px-6">
            {onBack ? (
              <Button variant="outline" className="h-12 gap-2 px-3 text-[1rem] font-semibold" onClick={onBack}>
                <ArrowLeft aria-hidden="true" className="size-5" />
                {backLabel ?? COMMON_TEXT.back}
              </Button>
            ) : (
              <Dialog.Close asChild>
                <Button variant="outline" className="h-12 gap-2 px-3 text-[1rem] font-semibold">
                  <ArrowLeft aria-hidden="true" className="size-5" />
                  {COMMON_TEXT.back}
                </Button>
              </Dialog.Close>
            )}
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
            {/* In the content flow, not a fixed bar, so it never takes space from
                Extra large text on small phones. */}
            {done && (
              <Button
                size="touch"
                className="mt-8 w-full sm:w-auto sm:min-w-48"
                onClick={() => onOpenChange(false)}
              >
                <Check aria-hidden="true" />
                {COMMON_TEXT.done}
              </Button>
            )}
          </div>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  )
}

export default ScreenDialog
