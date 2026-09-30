import type { ReactNode } from 'react'

type AppShellProps = {
  children: ReactNode
}

function AppShell({ children }: AppShellProps) {
  return (
    <div className="flex min-h-svh flex-col bg-background text-foreground">
      <header className="border-b border-border bg-card">
        <div className="mx-auto flex w-full max-w-2xl items-baseline gap-2 px-4 py-3 sm:px-6">
          <span className="text-xl font-extrabold tracking-wide text-primary">JUSTSAFE</span>
          <span className="text-base font-semibold text-muted-foreground">Trivia</span>
        </div>
      </header>

      <main className="mx-auto flex w-full max-w-2xl flex-1 flex-col px-4 py-8 sm:px-6">
        {children}
      </main>
    </div>
  )
}

export default AppShell
