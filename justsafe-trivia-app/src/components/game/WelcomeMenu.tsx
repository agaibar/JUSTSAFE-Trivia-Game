import { CircleHelp, Info, ShieldCheck, X } from 'lucide-react'
import { MenuDialog, MenuItem, MenuSeparator } from '@/components/layout/MenuDialog'
import { buttonVariants } from '@/components/ui/button'
import { COMMON_TEXT, HOME_TEXT } from '@/app/appText'
import { cn } from '@/lib/utils'

type WelcomeMenuProps = {
  open: boolean
  onOpenChange: (open: boolean) => void
  onOpenHowToPlay: () => void
  onOpenAbout: () => void
}

// The main menu outside a round. Future items (profile, language) join here only when
// they exist. Accessibility stays in the header. Privacy: a link to its own page.
function WelcomeMenu({ open, onOpenChange, onOpenHowToPlay, onOpenAbout }: WelcomeMenuProps) {
  return (
    <MenuDialog open={open} onOpenChange={onOpenChange} title={COMMON_TEXT.menu}>
      <MenuItem icon={CircleHelp} aria-haspopup="dialog" onClick={onOpenHowToPlay}>
        {COMMON_TEXT.howToPlay}
      </MenuItem>
      <MenuItem icon={Info} aria-haspopup="dialog" onClick={onOpenAbout}>
        {COMMON_TEXT.about}
      </MenuItem>
      <a
        href="/privacy"
        className={cn(
          buttonVariants({ variant: 'outline', size: 'touch' }),
          'h-auto min-h-14 w-full justify-start gap-3 py-3 text-left whitespace-normal',
        )}
      >
        <ShieldCheck aria-hidden="true" />
        {HOME_TEXT.privacy}
      </a>
      <MenuSeparator />
      <MenuItem icon={X} onClick={() => onOpenChange(false)}>
        {COMMON_TEXT.close}
      </MenuItem>
    </MenuDialog>
  )
}

export default WelcomeMenu
