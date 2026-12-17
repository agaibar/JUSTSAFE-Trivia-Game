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
    // data-ambient (experiment, Prisma Inmersivo): the ambient light of the neutral screens
    // ('prisma') and of the common map ('map'); absent under a category world.
    <div
      className="isolate flex min-h-svh flex-col bg-background text-foreground"
      data-ambient={scene === null ? 'prisma' : scene === 'common' ? 'map' : undefined}
    >
      <CategoryWorld scene={scene} />
      <header className="border-b border-border bg-card">
        {/* Brand on the left: the official JUSTSAFE logo (V5.2), on every screen. On the
            right: Accessibility, always present; the account (Sign in, or Profile when
            signed in); then the contextual Menu (start screen: How to play, About; in a
            round: Continue, Accessibility, How to play, Leave round).
            Header text keeps a fixed size; 64px is the minimum height (56px on desktop, a
            slightly smaller logo, 2026-11-20: more of the window for the game; the buttons
            keep their 44px targets). The logo never
            distorts: on narrow screens it scales down (its proportions kept) so the row
            never wraps or overlaps the buttons, whose labels and targets never shrink
            (D-A11Y-03). */}
        {/* The header spans the app's full width on every screen (an application, not a
            page column). */}
        <div className="mx-auto flex min-h-16 w-full max-w-screen-2xl flex-nowrap items-center justify-between gap-x-2 gap-y-2 px-3 py-2 max-lg:min-h-14 max-lg:py-1 min-[360px]:px-4 sm:gap-x-3 sm:px-6 lg:min-h-14 lg:px-8 lg:py-1.5">
          {/* The logo is the way home, like a web app's. */}
          <div className="flex min-w-0 flex-1">
            <button
              type="button"
              onClick={onHome}
              className="-mx-1.5 flex min-h-11 max-w-full min-w-0 items-center rounded-lg px-1.5 text-left transition-colors hover:bg-muted focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-ring"
            >
              {/* The official file, unmodified; the button keeps the name "JUSTSAFE Trivia". */}
              <img
                src={justsafeLogo}
                alt=""
                className="h-auto max-h-10 w-full max-w-28 min-w-10 self-center object-contain object-left sm:h-12 sm:max-h-none sm:w-auto sm:max-w-none lg:h-10"
              />
              <span className="sr-only">{APP_TEXT.homeButton}</span>
            </button>
          </div>
          <div className="ml-auto flex shrink-0 items-center gap-2">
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
          // at 1366 × 650, a phone held sideways). The 44rem step stops at 1024px, where the
          // short tier takes over (the named tier sorts before arbitrary queries).
          wide
            ? 'max-w-screen-2xl py-2 sm:py-6 lg:px-8 [@media(max-height:44rem)]:sm:max-lg:py-3 h-short:lg:py-2 [@media(max-height:32rem)]:sm:py-2'
            : // The Quiz's reading column: wide enough for its cards side by side on
              // tablets, with less air above and below (2026-11-17), less still on a short
              // screen, as the wide layout (2026-11-19); wider from 1280px (2026-11-20), so the
              // learning state's two columns take fewer lines. Phones (mobile review,
              // 2026-11-25): as little air as the game's (Trivia), so what is on top (the
              // players' row, the question card) starts right under the header.
              'max-w-3xl py-4 max-sm:py-2 sm:py-6 lg:max-w-6xl xl:max-w-7xl [@media(max-height:44rem)]:sm:py-3',
        )}
      >
        <SceneContext.Provider value={setScene}>{children}</SceneContext.Provider>
      </main>

      <AccessibilityPanel />
    </div>
  )
}

export default AppShell
