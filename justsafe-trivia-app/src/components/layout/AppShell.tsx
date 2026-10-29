import { useState, type ReactNode } from 'react'
import { Menu } from 'lucide-react'
import { useAccessibility } from '@/accessibility/accessibilityContext'
import AccessibilityPanel from '@/components/accessibility/AccessibilityPanel'
import AccessibilitySymbol from '@/components/accessibility/AccessibilitySymbol'
import { AccountHeaderButton } from '@/components/account/AccountEntry'
import CategoryWorld from '@/components/layout/CategoryWorld'
import HeaderButton from '@/components/layout/HeaderButton'
import { SceneContext } from '@/components/layout/sceneContext'
import type { CategoryId } from '@/types/question'
import { cn } from '@/lib/utils'

type AppShellProps = {
  children: ReactNode
  // Shown only where the Menu has real content (an active round for now).
  onOpenMenu?: () => void
  // A full-screen game layout (Trivia): the content uses the width of large screens and
  // projectors, with less vertical padding on phones. Off: the reading column (Quiz,
  // set-up, information screens).
  wide?: boolean
  // The logo goes home (App decides whether a game must be confirmed first).
  onHome: () => void
  // Sign in / Profile: outside an active round only, so the header keeps one row on
  // narrow phones while playing (a game is saved to the account it started with).
  showAccount?: boolean
}

function AppShell({ children, onOpenMenu, wide = false, onHome, showAccount = true }: AppShellProps) {
  const { setPanelOpen } = useAccessibility()
  // The category world behind the screen (V5.2); set by the screens with useCategoryScene.
  const [scene, setScene] = useState<CategoryId | null>(null)

  return (
    // isolate: the world layer (z -1) stays above this page ground and below the content.
    <div className="isolate flex min-h-svh flex-col bg-background text-foreground">
      <CategoryWorld categoryId={scene} />
      <header className="border-b border-border bg-card">
        {/* Brand on the left. On the right: Accessibility, always present; the account
            (Sign in, or Profile when signed in); then the contextual Menu (start screen:
            How to play, About; in a round: Continue, Accessibility, How to play, Leave
            round).
            Header text keeps a fixed size; 64px is the minimum height. On narrow
            screens the brand wraps first ("Trivia" under "JUSTSAFE") to keep one row;
            only if that is not enough does the row wrap, never shrinking labels or
            targets (D-A11Y-03). */}
        {/* The header spans the app's full width on every screen (an application, not a
            page column). */}
        <div className="mx-auto flex min-h-16 w-full max-w-screen-2xl flex-wrap items-center justify-between gap-x-2 gap-y-2 px-3 py-2 min-[360px]:px-4 sm:gap-x-3 sm:px-6 lg:px-8">
          {/* The logo is the way home, like a web app's. Its name keeps the visible text. */}
          <div className="flex flex-1 basis-0">
            <button
              type="button"
              onClick={onHome}
              className="-mx-1.5 flex min-h-11 flex-wrap items-baseline gap-x-2 rounded-lg px-1.5 text-left transition-colors hover:bg-muted focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-ring"
            >
              <span className="text-[1.25rem] font-extrabold tracking-wide text-primary">JUSTSAFE</span>
              <span className="text-[1rem] font-semibold text-muted-foreground">
                Trivia<span className="sr-only">, home</span>
              </span>
            </button>
          </div>
          <div className="ml-auto flex items-center gap-2">
            <HeaderButton icon={AccessibilitySymbol} label="Accessibility" onClick={() => setPanelOpen(true)} />
            {showAccount && <AccountHeaderButton />}
            {onOpenMenu && <HeaderButton icon={Menu} label="Menu" onClick={onOpenMenu} />}
          </div>
        </div>
      </header>

      <main
        className={cn(
          'mx-auto flex w-full flex-1 flex-col px-4 sm:px-6',
          wide ? 'max-w-screen-2xl py-2 sm:py-6 lg:px-8' : 'max-w-2xl py-8',
        )}
      >
        <SceneContext.Provider value={setScene}>{children}</SceneContext.Provider>
      </main>

      <AccessibilityPanel />
    </div>
  )
}

export default AppShell
