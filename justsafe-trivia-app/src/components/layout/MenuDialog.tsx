import type { ComponentProps, ComponentType, ReactNode } from 'react'
import { Dialog } from 'radix-ui'
import { useDialogReturnFocus } from '@/components/layout/useDialogReturnFocus'
import { Button } from '@/components/ui/button'
import { cn } from '@/lib/utils'

type MenuDialogProps = {
  open: boolean
  onOpenChange: (open: boolean) => void
  title: string
  description?: string
  // Lets an item reference the description (e.g. the exit confirmation).
  descriptionId?: string
  // Over another dialog (the Profile's Sign out and Delete account confirmations,
  // 2026-12-09): its veil and its panel above that dialog — otherwise the veil sits under
  // it (both panels are z-50) and the confirmation blends into the Profile — and the panel
  // drawn with the ink line and shadow, so it reads at once as a window of its own.
  stacked?: boolean
  children: ReactNode
}

// Compact centred dialog shared by the Welcome menu and the in-round (pause) menu.
// Plain buttons in a dialog, not role="menu". A tap outside does nothing: only an
// explicit choice or Escape closes it (in a round, a stray tap must not resume the game).
export function MenuDialog({
  open,
  onOpenChange,
  title,
  description,
  descriptionId,
  stacked = false,
  children,
}: MenuDialogProps) {
  const returnFocus = useDialogReturnFocus()

  return (
    <Dialog.Root open={open} onOpenChange={onOpenChange}>
      <Dialog.Portal>
        <Dialog.Overlay className={cn('fixed inset-0 bg-foreground/60', stacked ? 'z-[60] bg-foreground/70' : 'z-40')} />
        <Dialog.Content
          {...returnFocus}
          {...(description ? {} : { 'aria-describedby': undefined })}
          onPointerDownOutside={(event) => event.preventDefault()}
          className={cn(
            'fixed top-1/2 left-1/2 flex max-h-[calc(100svh-2rem)] w-[calc(100%-2rem)] max-w-sm -translate-x-1/2 -translate-y-1/2 flex-col gap-5 overflow-y-auto rounded-2xl bg-card p-5 text-card-foreground outline-none sm:p-6',
            stacked ? 'z-[60] border-2 border-ink shadow-ink' : 'z-50 border border-border shadow-xl',
          )}
        >
          <div className="flex flex-col gap-1">
            <Dialog.Title className="text-2xl font-bold">{title}</Dialog.Title>
            {description && (
              <Dialog.Description id={descriptionId} className="text-muted-foreground">
                {description}
              </Dialog.Description>
            )}
          </div>
          <div className="flex flex-col gap-3">{children}</div>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  )
}

// A Lucide icon or any decorative icon component (e.g. AccessibilitySymbol).
type MenuItemProps = ComponentProps<typeof Button> & {
  icon?: ComponentType<{ className?: string; 'aria-hidden'?: boolean | 'true' }>
}

// Large, left-aligned, wrapping buttons so labels stay readable at Extra large text.
export function MenuItem({ icon: Icon, variant = 'outline', children, ...props }: MenuItemProps) {
  return (
    <Button
      variant={variant}
      size="touch"
      className="h-auto min-h-14 w-full justify-start gap-3 py-3 text-left whitespace-normal"
      {...props}
    >
      {Icon && <Icon aria-hidden="true" />}
      {children}
    </Button>
  )
}

// Separates the "leave" choice from the others.
export function MenuSeparator() {
  return <div aria-hidden="true" className="my-2 border-t border-border" />
}
