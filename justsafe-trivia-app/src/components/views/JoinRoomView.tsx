import { useEffect, useId, useRef, useState } from 'react'
import { ArrowLeft, Info } from 'lucide-react'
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
      setFailure(refused ? refusalText(error.fields.code?.[0]) : SERVER_UNAVAILABLE)
      setBusy(false)
    }
  }

  return (
    <section aria-labelledby="join-title" className="mx-auto flex w-full max-w-xl flex-col gap-6">
      <div className="flex flex-col items-start gap-4">
        <Button variant="outline" onClick={onBack} className="h-auto min-h-12 gap-2 px-3 text-base">
          <ArrowLeft aria-hidden="true" className="size-5" />
          {COMMON_TEXT.back}
        </Button>
        <h1 id="join-title" ref={headingRef} tabIndex={-1} className="text-2xl font-bold outline-none sm:text-3xl">
          {JOIN_TEXT.title}
        </h1>
        <p className="text-muted-foreground">{JOIN_TEXT.intro}</p>
      </div>

      <form
        className="flex flex-col gap-6"
        onSubmit={(e) => {
          e.preventDefault()
          void join()
        }}
      >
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
        </div>

        <div aria-live="polite" className="min-h-7">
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

        <NameField value={name} onChange={setName} hint={JOIN_TEXT.nameHint} />

        {problem && (
          <p ref={problemRef} tabIndex={-1} className="flex items-start gap-2 font-semibold text-learning outline-none">
            <Info aria-hidden="true" className="mt-1 size-5 shrink-0" />
            {problem}
          </p>
        )}
        {failure && (
          <p role="alert" className="font-semibold text-learning">
            {failure}
          </p>
        )}

        <Button type="submit" size="touch" className="w-full sm:w-auto sm:self-start" disabled={busy}>
          {busy ? JOIN_TEXT.joining : JOIN_TEXT.join}
        </Button>
      </form>
    </section>
  )
}

export default JoinRoomView
