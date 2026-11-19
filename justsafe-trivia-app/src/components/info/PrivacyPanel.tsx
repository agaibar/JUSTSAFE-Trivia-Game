import { PRIVACY_NOTICE_TITLE } from '@/account/accountText'
import ScreenDialog from '@/components/layout/ScreenDialog'
import PrivacyNoticeContent from '@/legal/PrivacyNoticeContent'

type PrivacyPanelProps = {
  open: boolean
  onOpenChange: (open: boolean) => void
}

// The Privacy Notice inside the app (from Home's footer, the Menu and the first-access
// Welcome), like How to play and About: its Back, in the top bar that stays in view while
// the notice scrolls, returns to where it was opened. (/privacy shows the same text on a
// page of its own, for a direct link; account creation shows it within its form.)
function PrivacyPanel({ open, onOpenChange }: PrivacyPanelProps) {
  return (
    <ScreenDialog open={open} onOpenChange={onOpenChange} title={PRIVACY_NOTICE_TITLE} done>
      <div className="max-w-prose">
        <PrivacyNoticeContent headingLevel={3} />
      </div>
    </ScreenDialog>
  )
}

export default PrivacyPanel
