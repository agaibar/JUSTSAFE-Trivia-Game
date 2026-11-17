import { useState, type ReactNode } from 'react'
import justsafeLogo from '@/assets/brand/justsafe-logo.png'
import { Menu } from 'lucide-react'
import { useAccessibility } from '@/accessibility/accessibilityContext'
import AccessibilityPanel from '@/components/accessibility/AccessibilityPanel'
import AccessibilitySymbol from '@/components/accessibility/AccessibilitySymbol'
import { AccountHeaderButton } from '@/components/account/AccountEntry'
import CategoryWorld from '@/components/layout/CategoryWorld'
import HeaderButton from '@/components/layout/HeaderButton'
import { SceneContext, type Scene } from '@/components/layout/sceneContext'
import { cn } from '@/lib/utils'
import { APP_TEXT, COMMON_TEXT } from '@/app/appText'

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
  const [scene, setScene] = useState<Scene>(null)

  return (
    // isolate: the world layer (z -1) stays above this page ground and below the content.
    <div className="isolate flex min-h-svh flex-col bg-background text-foreground">
      <CategoryWorld scene={scene} />
      <header className="border-b border-border bg-card">
        {/* Brand on the left: the official JUSTSAFE logo (V5.2), on every screen. On the
            right: Accessibility, always present; the account (Sign in, or Profile when
            signed in); then the contextual Menu (start screen: How to play, About; in a
            round: Continue, Accessibility, How to play, Leave round).
            Header text keeps a fixed size; 64px is the minimum height. The logo never
            shrinks or distorts: on narrow screens the row wraps instead, never
            shrinking labels or targets (D-A11Y-03). */}
        {/* The header spans the app's full width on every screen (an application, not a
            page column). */}
        <div className="mx-auto flex min-h-16 w-full max-w-screen-2xl flex-wrap items-center justify-between gap-x-2 gap-y-2 px-3 py-2 min-[360px]:px-4 sm:gap-x-3 sm:px-6 lg:px-8">
          {/* The logo is the way home, like a web app's. */}
          <div className="flex flex-1 basis-0">
            <button
              type="button"
              onClick={onHome}
              className="-mx-1.5 flex min-h-11 items-center rounded-lg px-1.5 text-left transition-colors hover:bg-muted focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-ring"
            >
              {/* The official file, unmodified; the button keeps the name "JUSTSAFE Trivia". */}
              <img src={justsafeLogo} alt="" className="h-10 w-auto max-w-none shrink-0 self-center sm:h-12" />
              <span className="sr-only">{APP_TEXT.homeButton}</span>
            </button>
          </div>
          <div className="ml-auto flex items-center gap-2">
            <HeaderButton icon={AccessibilitySymbol} label={COMMON_TEXT.accessibility} onClick={() => setPanelOpen(true)} />
            {showAccount && <AccountHeaderButton />}
            {onOpenMenu && <HeaderButton icon={Menu} label={COMMON_TEXT.menu} onClick={onOpenMenu} />}
          </div>
        </div>
      </header>

      <main
        className={cn(
          'mx-auto flex w-full flex-1 flex-col px-4 sm:px-6',
          // Wide screens (the game): less air above and below on a short screen (a laptop
          // at 1366 × 650, a phone held sideways).
          wide
            ? 'max-w-screen-2xl py-2 sm:py-6 lg:px-8 [@media(max-height:44rem)]:sm:py-3 [@media(max-height:32rem)]:sm:py-2'
            : // The Quiz's reading column: wide enough for its cards side by side on
              // tablets, with less air above and below (2026-11-17).
              'max-w-3xl py-4 sm:py-6',
        )}
      >
        <SceneContext.Provider value={setScene}>{children}</SceneContext.Provider>
      </main>

      <AccessibilityPanel />
    </div>
  )
}

export default AppShell
