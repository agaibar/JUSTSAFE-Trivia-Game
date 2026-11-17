import { initialOf } from '@/account/profileFields'
import { cn } from '@/lib/utils'

// A round avatar with the first letter of the name (decorative: the name is always shown
// beside it). Used in the Profile and on the Home player panel.
function ProfileAvatar({ name, className }: { name: string; className?: string }) {
  return (
    <span
      aria-hidden="true"
      className={cn(
        'grid shrink-0 place-items-center rounded-full border-4 border-primary/30 bg-secondary font-extrabold text-primary shadow-sm',
        className,
      )}
    >
      {initialOf(name)}
    </span>
  )
}

export default ProfileAvatar
