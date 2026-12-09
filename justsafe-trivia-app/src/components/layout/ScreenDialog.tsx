import { useLayoutEffect, useRef, type CSSProperties, type ReactNode } from 'react'
import { ArrowLeft, Check } from 'lucide-react'
import { Dialog } from 'radix-ui'
import { useDialogReturnFocus } from '@/components/layout/useDialogReturnFocus'
import { Button } from '@/components/ui/button'
import { cn } from '@/lib/utils'
import { COMMON_TEXT } from '@/app/appText'

type ScreenDialogProps = {
  open: boolean
  onOpenChange: (open: boolean) => void
  // Usually words; a richer title (e.g. the explanation's category badge) is allowed.
  title: ReactNode
  description?: string
  // Adds the shared "Done" action at the end of the content (Back stays in the top bar):
  // for settings panels (Accessibility); panels that are only read close with Back.
  done?: boolean
  // A step inside the dialog (e.g. the Privacy Notice within Create account): Back and
  // Escape return from it instead of closing the dialog, and Back says where to
  // (`backLabel`, e.g. "Back to create account").
  onBack?: () => void
  backLabel?: string
  // false: neither a click or tap outside nor Escape closes it — only Back or another
  // deliberate action (Sign in and Create account, 2026-12-09: a stray click lost what was
  // typed). With `onBack`, Escape still returns from the step, as Back does.
  dismissible?: boolean
  // 'wide': the Profile uses most of the window, its content in columns, so it is seen at
  // once instead of scrolled (2026-11-20). 'reading': pages to read (How to play, About,
  // Privacy) in one wider column of text, ~75 characters a line, that scrolls naturally.
  // 'default': settings and forms (Accessibility, Sign in).
  size?: 'default' | 'wide' | 'reading'
  // An action at the right of the top bar, on Back and the title's row (How to play's
  // Listen, 2026-11-23), so it takes no room above the content.
  headerAction?: ReactNode
  // A panel with its own look (the explanation: its category's colours, 2026-11-23): extra
  // classes for the panel, its top bar and its content, and custom properties they use.
  className?: string
  headerClassName?: string
  bodyClassName?: string
  style?: CSSProperties
  // Which step of the dialog its content is (e.g. Create account, or the Privacy Notice
  // shown in its place). The content scrolls in one box shared by every step: without a
  // step of its own, a step would open where the previous one was scrolled to (the
  // notice, part-way down: 2026-11-23). Each step opens at its top; coming back to a
  // step, the focus returned to its opener brings that into view.
  scrollKey?: string
  // Phones (2026-11-25): Back and the action on the first row, the title across the whole
  // row under them (the explanation's category badge, never squeezed between the two).
  titleBelowOnPhones?: boolean
  // Extra classes for the title (the explanation: on phones, its category band under the
  // white row of Back and Listen, 2026-11-25).
  titleClassName?: string
  children: ReactNode
}

// Page-like modal for panels the player reads or configures (Accessibility, later
// How to play and About). Full screen on phones, a centred panel on larger screens.
// Radix handles the focus trap, Escape, and returning focus to the opener; the game
// underneath keeps its state, so no router is needed.
function ScreenDialog({
  open,
  onOpenChange,
  title,
  description,
  done,
  onBack,
  backLabel,
  dismissible = true,
  size = 'default',
  headerAction,
  className,
  headerClassName,
  bodyClassName,
  style,
  scrollKey,
  titleBelowOnPhones = false,
  titleClassName,
  children,
}: ScreenDialogProps) {
  const large = size !== 'default'
  const returnFocus = useDialogReturnFocus()
  const body = useStepScroll(scrollKey)

  return (
    <Dialog.Root open={open} onOpenChange={onOpenChange}>
      <Dialog.Portal>
        <Dialog.Overlay className="fixed inset-0 z-40 bg-foreground/60" />
        <Dialog.Content
          // Without a description, opt out explicitly (Radix otherwise warns).
          {...(description ? {} : { 'aria-describedby': undefined })}
          {...returnFocus}
          style={style}
          onEscapeKeyDown={
            onBack
              ? (event) => {
                  event.preventDefault()
                  onBack()
                }
              : dismissible
                ? undefined
                : (event) => event.preventDefault()
          }
          onInteractOutside={dismissible ? undefined : (event) => event.preventDefault()}
          className={cn(
            'fixed inset-0 z-50 flex flex-col bg-background text-foreground outline-none sm:inset-auto sm:top-1/2 sm:left-1/2 sm:w-[calc(100%-2rem)] sm:-translate-x-1/2 sm:-translate-y-1/2 sm:overflow-hidden sm:rounded-2xl sm:border sm:border-border sm:shadow-xl',
            size === 'wide' && 'sm:max-h-[calc(100svh-2rem)] sm:max-w-7xl',
            size === 'reading' && 'sm:max-h-[calc(100svh-2rem)] sm:max-w-4xl',
            size === 'default' && 'sm:max-h-[85svh] sm:max-w-2xl',
            className,
          )}
        >
          {/* With an action (Listen), the bar may take a second row on a very narrow screen
              (or zoomed in), rather than squeezing the title. */}
          <div
            className={cn(
              'flex min-h-16 shrink-0 items-center gap-3 border-b border-border bg-card px-4 sm:px-6',
              headerAction && 'flex-wrap py-1.5',
              // Phones (mobile review, 2026-11-24): the action stays on the title's row (the
              // title may take two lines) — never a row of its own.
              headerAction && 'max-sm:flex-nowrap max-sm:gap-2 max-sm:px-3',
              titleBelowOnPhones && 'max-sm:flex-wrap max-sm:gap-y-1.5 max-sm:pt-2 max-sm:pb-2.5',
              headerClassName,
            )}
          >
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
            <Dialog.Title
              className={cn(
                'min-w-0 text-[1.25rem] leading-tight font-bold max-sm:[overflow-wrap:anywhere]',
                // Under Back and the action (not focusable: the keyboard order is unchanged).
                titleBelowOnPhones &&
                  'max-sm:order-last max-sm:flex max-sm:basis-full max-sm:[&>:last-child]:w-full max-sm:[&>:last-child]:justify-center max-sm:[&>:last-child]:whitespace-nowrap',
                titleClassName,
              )}
            >
              {title}
            </Dialog.Title>
            {headerAction && <div className="ml-auto shrink-0">{headerAction}</div>}
          </div>
          <div
            ref={body}
            className={cn(
              'flex-1 overflow-y-auto px-4 sm:px-6',
              large ? 'py-5 lg:px-8' : 'py-6',
              // Phones: a little less air above and below.
              'max-sm:py-4',
              // The Profile: a little less air above and below, so it fits a laptop's window.
              size === 'wide' && 'lg:py-4',
              bodyClassName,
            )}
          >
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

// A new step of the dialog (scrollKey) starts at its top: set in a layout effect, after
// the step's content is in the page and before it is painted (no frame at the previous
// step's position), and before the step's own effects move the focus (which then scrolls
// only if what it focuses is out of view). The first opening needs nothing: the content
// is mounted afresh.
// Returns the ref for the scrolling box.
function useStepScroll(scrollKey: string | undefined) {
  const body = useRef<HTMLDivElement>(null)
  const current = useRef(scrollKey)
  useLayoutEffect(() => {
    if (current.current === scrollKey) return
    current.current = scrollKey
    body.current?.scrollTo({ top: 0 })
  }, [scrollKey])
  return body
}

export default ScreenDialog
