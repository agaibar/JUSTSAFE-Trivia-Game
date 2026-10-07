import type { ReactNode } from 'react'
import { Accessibility, Menu } from 'lucide-react'
import { useAccessibility } from '@/accessibility/accessibilityContext'
import AccessibilityPanel from '@/components/accessibility/AccessibilityPanel'
import HeaderButton from '@/components/layout/HeaderButton'

type AppShellProps = {
  children: ReactNode
  // Shown only where the Menu has real content (an active round for now).
  onOpenMenu?: () => void
}

function AppShell({ children, onOpenMenu }: AppShellProps) {
  const { setPanelOpen } = useAccessibility()

  return (
    <div className="flex min-h-svh flex-col bg-background text-foreground">
      <header className="border-b border-border bg-card">
        {/* Brand on the left. On the right: Accessibility, always present, then the
            contextual Menu (Welcome: How to play, About; in a round: Continue,
            Accessibility, Exit; How to play in 5d) where it has real content.
            Header text keeps a fixed size; 64px is the minimum height, and the row
            wraps and grows rather than shrinking labels or targets (D-A11Y-03). */}
        <div className="mx-auto flex min-h-16 w-full max-w-2xl flex-wrap items-center justify-between gap-x-3 gap-y-2 px-4 py-2 sm:px-6">
          <div className="flex flex-wrap items-baseline gap-x-2">
            <span className="text-[1.25rem] font-extrabold tracking-wide text-primary">JUSTSAFE</span>
            <span className="text-[1rem] font-semibold text-muted-foreground">Trivia</span>
          </div>
          <div className="ml-auto flex items-center gap-2">
            <HeaderButton icon={Accessibility} label="Accessibility" onClick={() => setPanelOpen(true)} />
            {onOpenMenu && <HeaderButton icon={Menu} label="Menu" onClick={onOpenMenu} />}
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
