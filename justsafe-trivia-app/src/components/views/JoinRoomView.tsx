import { useEffect, useId, useRef, useState } from 'react'
import { ArrowLeft, Info } from 'lucide-react'
import HomeWorld from '@/components/home/HomeWorld'
import NameField from '@/components/multiplayer/NameField'
import { Button } from '@/components/ui/button'
import { useFocusOnMount } from '@/hooks/useFocusOnMount'
import { ticketFor } from '@/multiplayer/deviceTokens'
import {
  enterCodeText,
  GAME_NAMES,
  JOIN_TEXT,
  playersCount,
  refusalText,
  ROOM_TEXT,
  SERVER_UNAVAILABLE,
} from '@/multiplayer/lobbyText'
import { CODE_LENGTH, normaliseCode } from '@/multiplayer/roomCode'
import { ApiError } from '@/services/apiClient'
import { joinRoom, previewRoom } from '@/services/roomsApi'
import type { RoomMembership, RoomPreview } from '@/types/room'
import { COMMON_TEXT } from '@/app/appText'

type JoinRoomViewProps = {
  // From a scanned QR or a shared link: already filled in.
  initialCode: string | null
  // Signed in: the account's display name, suggested (still editable).
  accountName?: string
  onJoined: (membership: RoomMembership) => void
  onBack: () => void
}

type Check = { status: 'idle' | 'checking' } | { status: 'ok'; preview: RoomPreview } | { status: 'problem'; text: string }

// Multiplayer · Multiple devices: join a room with its code (typed, or filled in by the
// link) and your name. Whether the room can be joined is checked as soon as the code is
// complete, so a closed or started room says so before anyone types a name.
function JoinRoomView({ initialCode, accountName, onJoined, onBack }: JoinRoomViewProps) {
  const headingRef = useFocusOnMount<HTMLHeadingElement>()
  const codeId = useId()
  const problemRef = useRef<HTMLParagraphElement>(null)
  const checkRef = useRef<HTMLParagraphElement>(null)
  const [typed, setTyped] = useState(initialCode ?? '')
  const [name, setName] = useState(accountName ?? '')
  // The answer of the room check, for the code it was asked about.
  const [answer, setAnswer] = useState<{ code: string; check: Check } | null>(null)
  const [busy, setBusy] = useState(false)
  const [failure, setFailure] = useState<string | null>(null)
  const code = normaliseCode(typed)
  const check: Check = !code ? { status: 'idle' } : answer?.code === code ? answer.check : { status: 'checking' }

  useEffect(() => {
    if (!code) return
    let current = true
    const answered = (result: Check) => current && setAnswer({ code, check: result })
    previewRoom(code)
      .then((preview) =>
        answered(
          preview.joinable === 'open' || ticketFor(code)
            ? { status: 'ok', preview }
            : { status: 'problem', text: refusalText(preview.joinable) },
        ),
      )
      .catch((error: unknown) => {
        const unavailable = !(error instanceof ApiError) || error.kind === 'unavailable'
        answered({ status: 'problem', text: unavailable ? SERVER_UNAVAILABLE : refusalText('not_found') })
      })
    return () => {
      current = false
    }
  }, [code])

  // The room check's own refusal is said in its live region (below the code), and then it
  // is the only problem shown; otherwise, what is still missing on this form.
  const problem =
    check.status === 'problem'
      ? null
      : !code
        ? enterCodeText(CODE_LENGTH)
        : name.trim() === ''
          ? ROOM_TEXT.nameMissing
          : null

  const join = async () => {
    if (check.status === 'problem') {
      checkRef.current?.focus()
      return
    }
    if (problem || !code || check.status !== 'ok') {
      problemRef.current?.focus()
      return
    }
    setBusy(true)
    setFailure(null)
    try {
      onJoined(await joinRoom(code, name.trim(), ticketFor(code)?.token))
    } catch (error) {
      const refused = error instanceof ApiError && error.kind === 'rejected'
      setFailure(refused ? refusalText(error.fields.code?.[0], error.fields.detail?.[0]) : SERVER_UNAVAILABLE)
      setBusy(false)
    }
  }

  return (
    // From 640px (2026-11-19): Back on the title's row, the room code and your name side by
    // side (what the room is, under its code), then Join: the whole form high on the page.
    // 2026-11-20: the form on a V5.2 game card with the thin JUSTSAFE ochre band (as the
    // results' header); from 1024px the Home world beside it (decorative, the board and the
    // die the game is played with), so the screen is as finished as the rest of the app.
    <section
      aria-labelledby="join-title"
      className="mx-auto flex w-full max-w-3xl flex-col gap-6 max-sm:gap-3 sm:gap-5 lg:max-w-6xl"
    >
      {/* Phones (2026-11-25): "Join a room" on Back's row, as the main title; the intro for
          screen readers only (the fields say what to do). The form is compact, with room left
          under it for what may appear (the room's state, a missing name, no connection). */}
      <div className="flex flex-col items-start gap-4 max-sm:flex-row max-sm:items-center max-sm:gap-3 sm:flex-row sm:items-center sm:gap-5">
        <Button variant="outline" onClick={onBack} className="h-auto min-h-12 gap-2 px-3 text-base">
          <ArrowLeft aria-hidden="true" className="size-5" />
          {COMMON_TEXT.back}
        </Button>
        <div className="flex flex-col gap-4 max-sm:min-w-0 max-sm:gap-0 sm:flex-row sm:flex-wrap sm:items-baseline sm:gap-x-3 sm:gap-y-0.5">
          <h1 id="join-title" ref={headingRef} tabIndex={-1} className="text-2xl font-bold outline-none sm:text-3xl">
            {JOIN_TEXT.title}
          </h1>
          <p className="text-muted-foreground max-sm:sr-only">{JOIN_TEXT.intro}</p>
        </div>
      </div>

      <div className="grid grid-cols-[minmax(0,1fr)] gap-8 lg:grid-cols-[minmax(0,1.35fr)_minmax(0,1fr)] lg:items-center lg:gap-12">
      <div className="card-game flex flex-col overflow-hidden">
      <div aria-hidden="true" className="h-2 border-b-2 border-ink bg-reward" />
      <form
        className="flex flex-col gap-6 p-5 max-sm:gap-4 max-sm:p-4 sm:gap-5 sm:p-6 lg:p-8"
        onSubmit={(e) => {
          e.preventDefault()
          void join()
        }}
      >
        <div className="grid grid-cols-[minmax(0,1fr)] gap-6 max-sm:gap-3 sm:grid-cols-2 sm:items-start sm:gap-x-8 sm:gap-y-5">
        <div className="flex flex-col gap-1">
          <label htmlFor={codeId} className="text-lg font-semibold">
            {JOIN_TEXT.roomCode}
          </label>
          <p id={`${codeId}-hint`} className="text-base text-muted-foreground">
            {CODE_LENGTH} letters and numbers, shown on the host’s screen.
          </p>
          <input
            id={codeId}
            type="text"
            value={typed}
            maxLength={CODE_LENGTH + 4}
            autoComplete="off"
            autoCapitalize="characters"
            spellCheck={false}
            aria-describedby={`${codeId}-hint`}
            onChange={(e) => setTyped(e.target.value)}
            className="min-h-14 w-full max-w-xs rounded-xl border-2 border-input bg-card px-4 py-2 font-mono text-2xl font-bold tracking-[0.3em] uppercase outline-none focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-ring"
          />
        <div aria-live="polite" className="mt-2 min-h-7 max-sm:mt-1">
          {check.status === 'checking' && <p className="text-muted-foreground">{JOIN_TEXT.looking}</p>}
          {check.status === 'ok' && (
            <p className="font-semibold">
              {GAME_NAMES[check.preview.game_type]} · {playersCount(check.preview)}
            </p>
          )}
          {check.status === 'problem' && (
            <p
              ref={checkRef}
              tabIndex={-1}
              className="flex items-start gap-2 text-lg font-semibold text-learning outline-none"
            >
              <Info aria-hidden="true" className="mt-1 size-5 shrink-0" />
              {check.text}
            </p>
          )}
        </div>
        </div>

        <NameField value={name} onChange={setName} hint={JOIN_TEXT.nameHint} />
        </div>

        {problem && (
          <p ref={problemRef} tabIndex={-1} className="flex items-start gap-2 font-semibold text-learning outline-none">
            <Info aria-hidden="true" className="mt-1 size-5 shrink-0" />
            {problem}
          </p>
        )}
        {/* Phones (2026-11-26): a little smaller and snug, so a refusal ("This account is
            already in this game…") fits the screen above Join, without a scroll. */}
        {failure && (
          <p role="alert" className="font-semibold text-learning max-sm:text-base max-sm:leading-snug">
            {failure}
          </p>
        )}

        <Button type="submit" size="touch" className="w-full sm:w-auto sm:self-start" disabled={busy}>
          {busy ? JOIN_TEXT.joining : JOIN_TEXT.join}
        </Button>
      </form>
      </div>

      {/* Large screens only: on phones and tablets the form stays high and short. */}
      <div className="hidden lg:mx-auto lg:block lg:w-full lg:max-w-md">
        <HomeWorld />
      </div>
      </div>
    </section>
  )
}

export default JoinRoomView
