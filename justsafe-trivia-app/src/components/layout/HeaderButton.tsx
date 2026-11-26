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
      // Label (16px) and target (48px) never shrink (D-A11Y-03); from 640px, with the label
      // beside it, a slightly smaller icon and padding keep the controls in proportion.
      // Phones (mobile review, 2026-11-24): the same label and 48px target, less air around
      // them, so the header leaves the game more of the screen.
      className="h-auto min-h-12 min-w-12 flex-col gap-0.5 px-2 py-1 text-[1rem] leading-tight font-semibold max-sm:gap-0 max-sm:py-0.5 sm:flex-row sm:gap-1.5 sm:px-2.5"
    >
      <Icon aria-hidden="true" className="size-6 max-sm:size-5 sm:size-5" />
      {label}
    </Button>
  )
}

export default HeaderButton
