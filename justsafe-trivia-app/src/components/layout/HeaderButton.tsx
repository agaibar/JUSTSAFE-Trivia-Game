import type { ComponentType } from 'react'
import { Button } from '@/components/ui/button'

type HeaderButtonProps = {
  // A Lucide icon or any decorative icon component (e.g. AccessibilitySymbol).
  icon: ComponentType<{ className?: string; 'aria-hidden'?: boolean | 'true' }>
  label: string
  onClick: () => void
}

// Header control that opens a dialog. Always icon + visible label, at least 48px:
// on narrow screens the icon sits above the label instead of shrinking anything.
// Fixed type size (D-A11Y-03); the header grows in height instead of overflowing.
function HeaderButton({ icon: Icon, label, onClick }: HeaderButtonProps) {
  return (
    <Button
      variant="outline"
      aria-haspopup="dialog"
      onClick={onClick}
      className="h-auto min-h-12 min-w-12 flex-col gap-0.5 px-2 py-1 text-[1rem] leading-tight font-semibold sm:flex-row sm:gap-2 sm:px-3"
    >
      <Icon aria-hidden="true" className="size-6" />
      {label}
    </Button>
  )
}

export default HeaderButton
