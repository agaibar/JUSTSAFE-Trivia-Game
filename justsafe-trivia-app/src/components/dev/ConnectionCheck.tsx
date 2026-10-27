import { useCallback, useEffect, useState } from 'react'
import { CircleCheck, CircleX, LoaderCircle } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { checkBackendHealth } from '@/services/backendHealth'
import { checkRealtimeHealth, realtimeUrl, type RealtimeHealth } from '@/services/realtime'
import { cn } from '@/lib/utils'

type Check = { state: 'checking' } | { state: 'ok'; detail: string } | { state: 'failed'; detail: string }

// Development only (/connection-check): does this device reach the app, the API and the
// realtime channel? Used to test the local-network setup from a phone (backend/README.md).
// Not linked anywhere; not part of the production build.
function ConnectionCheck() {
  const [api, setApi] = useState<Check>({ state: 'checking' })
  const [socket, setSocket] = useState<Check>({ state: 'checking' })

  // Each result is set when its answer arrives (the API first, then the live connection).
  const probe = useCallback(
    () =>
      checkBackendHealth()
        .then((health) => setApi(apiCheck(health)))
        .then(() => checkRealtimeHealth())
        .then((live) => setSocket(socketCheck(live))),
    [],
  )

  // On load (the state already says "checking").
  useEffect(() => {
    void probe()
  }, [probe])

  const run = () => {
    setApi({ state: 'checking' })
    setSocket({ state: 'checking' })
    void probe()
  }

  const done = api.state !== 'checking' && socket.state !== 'checking'
  const allOk = api.state === 'ok' && socket.state === 'ok'

  return (
    <main className="mx-auto flex min-h-svh max-w-xl flex-col gap-6 bg-background px-4 py-8 text-foreground">
      <h1 className="text-2xl font-bold">Connection check</h1>
      <p className="text-muted-foreground">
        This device opened <span className="font-semibold break-all text-foreground">{window.location.origin}</span>
      </p>
      <ul className="flex flex-col gap-3">
        <Row label="App" check={{ state: 'ok', detail: 'Loaded' }} />
        <Row label="API (/api/health/)" check={api} />
        <Row label={`Live connection (${realtimeUrl('health/').replace(/^wss?:\/\/[^/]+/, '')})`} check={socket} />
      </ul>
      <p role="status" className="font-semibold">
        {done
          ? allOk
            ? 'Everything works from this device.'
            : 'Something is not reachable from this device.'
          : 'Checking…'}
      </p>
      <div className="flex flex-wrap gap-3">
        <Button size="touch" onClick={run} disabled={!done}>
          Check again
        </Button>
        <Button size="touch" variant="outline" asChild>
          <a href="/">Open the game</a>
        </Button>
      </div>
    </main>
  )
}

const apiCheck = (health: Awaited<ReturnType<typeof checkBackendHealth>>): Check =>
  health === 'ok' ? { state: 'ok', detail: 'Server and database answer' } : { state: 'failed', detail: 'Not reachable' }

const socketCheck = (live: RealtimeHealth): Check =>
  live.status === 'ok'
    ? { state: 'ok', detail: `Connected · ping answered in ${live.roundTripMs} ms` }
    : { state: 'failed', detail: 'Not reachable' }

function Row({ label, check }: { label: string; check: Check }) {
  const Icon = check.state === 'checking' ? LoaderCircle : check.state === 'ok' ? CircleCheck : CircleX
  return (
    <li className="flex items-start gap-3 rounded-xl border-2 border-border bg-card p-4">
      <Icon
        aria-hidden="true"
        className={cn(
          'mt-0.5 size-6 shrink-0',
          check.state === 'ok' && 'text-success',
          check.state === 'failed' && 'text-destructive',
          check.state === 'checking' && 'animate-spin text-muted-foreground',
        )}
      />
      <div className="flex flex-col">
        <span className="font-semibold">{label}</span>
        <span className="text-muted-foreground">{check.state === 'checking' ? 'Checking…' : check.detail}</span>
      </div>
    </li>
  )
}

export default ConnectionCheck
