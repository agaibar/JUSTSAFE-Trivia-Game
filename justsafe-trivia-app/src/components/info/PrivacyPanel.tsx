import { PRIVACY_NOTICE_TITLE } from '@/account/accountText'
import ScreenDialog from '@/components/layout/ScreenDialog'
import PrivacyNoticeContent from '@/legal/PrivacyNoticeContent'

type PrivacyPanelProps = {
  open: boolean
  onOpenChange: (open: boolean) => void
}

// The Privacy Notice inside the app (from Home's footer, the Menu and the first-access
// Welcome), like How to play and About: its Back, in the top bar that stays in view while
// the notice scrolls, returns to where it was opened (Escape too). It is information to
// read, not something to confirm: no "Done" at its end. (/privacy shows the same text on
// a page of its own, for a direct link; account creation shows it within its form.)
// One wider column to read, that scrolls (2026-11-20).
function PrivacyPanel({ open, onOpenChange }: PrivacyPanelProps) {
  return (
    <ScreenDialog open={open} onOpenChange={onOpenChange} title={PRIVACY_NOTICE_TITLE} size="reading">
      <div className="mx-auto max-w-[75ch]">
        <PrivacyNoticeContent headingLevel={3} />
      </div>
    </ScreenDialog>
  )
}

export default PrivacyPanel
