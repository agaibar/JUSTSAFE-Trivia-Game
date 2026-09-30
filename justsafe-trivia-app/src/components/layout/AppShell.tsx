import type { ReactNode } from 'react'

type AppShellProps = {
  children: ReactNode
}

function AppShell({ children }: AppShellProps) {
  return (
    <div className="flex min-h-svh flex-col bg-background text-foreground">
      <header className="border-b border-border bg-card">
        {/* Fixed-height row: brand on the left; the right side is kept free for the
            future game menu (pause, exit, accessibility settings). */}
        <div className="mx-auto flex min-h-16 w-full max-w-2xl items-center justify-between gap-4 px-4 sm:px-6">
          <div className="flex items-baseline gap-2">
            <span className="text-xl font-extrabold tracking-wide text-primary">JUSTSAFE</span>
            <span className="text-base font-semibold text-muted-foreground">Trivia</span>
          </div>
        </div>
      </header>

      <main className="mx-auto flex w-full max-w-2xl flex-1 flex-col px-4 py-8 sm:px-6">
        {children}
      </main>
    </div>
  )
}

export default AppShell
