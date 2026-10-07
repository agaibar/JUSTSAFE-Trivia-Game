import type { ReactNode } from 'react'
import { Accessibility } from 'lucide-react'
import { useAccessibility } from '@/accessibility/accessibilityContext'
import AccessibilityPanel from '@/components/accessibility/AccessibilityPanel'
import { Button } from '@/components/ui/button'

type AppShellProps = {
  children: ReactNode
}

function AppShell({ children }: AppShellProps) {
  const { setPanelOpen } = useAccessibility()

  return (
    <div className="flex min-h-svh flex-col bg-background text-foreground">
      <header className="border-b border-border bg-card">
        {/* Brand on the left. On the right: Accessibility, always present, then the
            contextual Menu (Welcome: How to play, About; in a round: Continue,
            Accessibility, How to play, Exit) once it has real content.
            The header keeps a fixed type size so it always fits (even at 320px with
            Extra large text); everything in <main> scales with the text-size setting. */}
        <div className="mx-auto flex min-h-16 w-full max-w-2xl items-center justify-between gap-3 px-4 py-2 sm:px-6">
          <div className="flex flex-wrap items-baseline gap-x-2">
            <span className="text-[1.25rem] font-extrabold tracking-wide text-primary">JUSTSAFE</span>
            <span className="text-[1rem] font-semibold text-muted-foreground">Trivia</span>
          </div>
          <div className="flex items-center gap-2">
            <Button
              variant="outline"
              aria-haspopup="dialog"
              onClick={() => setPanelOpen(true)}
              // Narrow screens: icon above a visible label, so a second control fits.
              className="h-auto min-h-12 flex-col gap-0.5 px-2 py-1 text-[0.875rem] leading-tight font-semibold sm:flex-row sm:gap-2 sm:px-3 sm:text-[1rem]"
            >
              <Accessibility aria-hidden="true" className="size-6" />
              Accessibility
            </Button>
          </div>
        </div>
      </header>

      <main className="mx-auto flex w-full max-w-2xl flex-1 flex-col px-4 py-8 sm:px-6">
        {children}
      </main>

      <AccessibilityPanel />
    </div>
  )
}

export default AppShell
