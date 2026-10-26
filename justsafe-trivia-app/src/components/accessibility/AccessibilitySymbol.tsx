import { cn } from '@/lib/utils'

// The project's accessibility symbol (public/assets), used wherever Accessibility is
// offered: a vector with a transparent background, so it stays sharp at any size and
// sits on any surface. Decorative: it always comes with the visible "Accessibility"
// label, which names the control. The symbol is not square, so it is fitted inside the
// icon box. Default 20px, like the other icons in menu buttons; callers can pass a size.
function AccessibilitySymbol({ className }: { className?: string; 'aria-hidden'?: boolean | 'true' }) {
  return (
    <img
      src={`${import.meta.env.BASE_URL}assets/accessibility-symbol.svg`}
      alt=""
      aria-hidden="true"
      draggable={false}
      className={cn('size-5 shrink-0 object-contain', className)}
    />
  )
}

export default AccessibilitySymbol
