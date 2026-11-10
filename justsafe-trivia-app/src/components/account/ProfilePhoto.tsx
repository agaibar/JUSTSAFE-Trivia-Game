import { useEffect, useRef, useState, type ChangeEvent } from 'react'
import { Camera, Trash2 } from 'lucide-react'
import { useAccount } from '@/account/accountContext'
import {
  ADD_PHOTO,
  CHANGE_PHOTO,
  formErrors,
  PHOTO_HINT,
  PHOTO_REMOVED,
  PHOTO_WRONG_FILE,
  PROFILE_PHOTO_ALT,
  PHOTO_UPDATED,
  REMOVE_PHOTO,
  UPLOADING_PHOTO,
} from '@/account/accountText'
import FormMessage from '@/components/account/FormMessage'
import { Button } from '@/components/ui/button'

const ACCEPTED = ['image/jpeg', 'image/png', 'image/webp']
const MAX_BYTES = 5 * 1024 * 1024
const WRONG_FILE = PHOTO_WRONG_FILE

// The profile photo: a round preview (the chosen picture shows at once while it uploads),
// or the first letter of the name when there is none. Choosing a file uploads it; the
// backend stores a small copy without any metadata (backend/README.md).
function ProfilePhoto({ name }: { name: string }) {
  const { state, uploadPhoto, removePhoto } = useAccount()
  const photoUrl = state.status === 'authenticated' ? state.account.profile.photoUrl : null
  const inputRef = useRef<HTMLInputElement>(null)
  const [preview, setPreview] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)
  const [message, setMessage] = useState<{ tone: 'error' | 'success'; text: string } | null>(null)

  useEffect(() => () => void (preview && URL.revokeObjectURL(preview)), [preview])

  const choose = async (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0]
    event.target.value = ''
    if (!file) return
    if (!ACCEPTED.includes(file.type) || file.size > MAX_BYTES) {
      setMessage({ tone: 'error', text: WRONG_FILE })
      return
    }
    setPreview(URL.createObjectURL(file))
    setBusy(true)
    setMessage(null)
    try {
      await uploadPhoto(file)
      setMessage({ tone: 'success', text: PHOTO_UPDATED })
    } catch (error) {
      setMessage({
        tone: 'error',
        text: formErrors(error, ['photo']).fields.photo ?? formErrors(error).form ?? WRONG_FILE,
      })
    } finally {
      setPreview(null)
      setBusy(false)
    }
  }

  const remove = async () => {
    setBusy(true)
    setMessage(null)
    try {
      await removePhoto()
      setMessage({ tone: 'success', text: PHOTO_REMOVED })
    } catch (error) {
      setMessage({ tone: 'error', text: formErrors(error).form ?? WRONG_FILE })
    } finally {
      setBusy(false)
    }
  }

  const shown = preview ?? photoUrl
  const initial = (name.trim()[0] ?? '?').toUpperCase()

  return (
    <div className="flex flex-col gap-3">
      <div className="flex flex-wrap items-center gap-4 sm:gap-6">
        <span className="relative grid size-24 shrink-0 place-items-center overflow-hidden rounded-full border-4 border-primary/30 bg-secondary text-4xl font-extrabold text-primary shadow-sm sm:size-28">
          {shown ? (
            // The photo is the person's own; its description is the context ("Your photo").
            <img
              src={shown}
              alt={PROFILE_PHOTO_ALT}
              className={busy ? 'size-full object-cover opacity-60' : 'size-full object-cover'}
            />
          ) : (
            <span aria-hidden="true">{initial}</span>
          )}
        </span>
        <div className="flex flex-col gap-2">
          <div className="flex flex-wrap gap-2">
            <Button
              type="button"
              variant="outline"
              size="touch"
              disabled={busy}
              onClick={() => inputRef.current?.click()}
            >
              <Camera aria-hidden="true" />
              {photoUrl ? CHANGE_PHOTO : ADD_PHOTO}
            </Button>
            {photoUrl && (
              <Button type="button" variant="ghost" size="touch" disabled={busy} onClick={() => void remove()}>
                <Trash2 aria-hidden="true" />
                {REMOVE_PHOTO}
              </Button>
            )}
          </div>
          <p className="text-base text-muted-foreground">{PHOTO_HINT}</p>
        </div>
        {/* The real control is the button above; this input only opens the file picker. */}
        <input
          ref={inputRef}
          type="file"
          accept={ACCEPTED.join(',')}
          tabIndex={-1}
          aria-hidden="true"
          className="sr-only"
          onChange={(e) => void choose(e)}
        />
      </div>
      {busy && preview && (
        <p role="status" className="text-base text-muted-foreground">
          {UPLOADING_PHOTO}
        </p>
      )}
      {message && <FormMessage tone={message.tone}>{message.text}</FormMessage>}
    </div>
  )
}

export default ProfilePhoto
