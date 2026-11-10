import { CircleHelp, LogOut, Play } from 'lucide-react'
import AccessibilitySymbol from '@/components/accessibility/AccessibilitySymbol'
import { MenuDialog, MenuItem, MenuSeparator } from '@/components/layout/MenuDialog'
import { ROOM_MENU_DESCRIPTION, ROOM_TEXT } from '@/multiplayer/lobbyText'
import { COMMON_TEXT } from '@/app/appText'

type RoomGameMenuProps = {
  open: boolean
  onOpenChange: (open: boolean) => void
  onOpenAccessibility: () => void
  onOpenHowToPlay: () => void
  // Asks first (LeaveRoomDialog): this menu only closes and hands over.
  onLeave: () => void
}

// The Menu during a game on several devices: the in-round menu's items, but not a pause
// (the game runs on the server for everyone), so it says so instead of "Game paused".
// Leaving opens the room's own confirmation, which the server is told about.
function RoomGameMenu({ open, onOpenChange, onOpenAccessibility, onOpenHowToPlay, onLeave }: RoomGameMenuProps) {
  return (
    <MenuDialog open={open} onOpenChange={onOpenChange} title={COMMON_TEXT.menu} description={ROOM_MENU_DESCRIPTION}>
      {/* First in order, so it receives focus when the menu opens. */}
      <MenuItem icon={Play} variant="default" onClick={() => onOpenChange(false)}>
        {ROOM_TEXT.backToGame}
      </MenuItem>
      <MenuItem icon={AccessibilitySymbol} aria-haspopup="dialog" onClick={onOpenAccessibility}>
        {COMMON_TEXT.accessibility}
      </MenuItem>
      <MenuItem icon={CircleHelp} aria-haspopup="dialog" onClick={onOpenHowToPlay}>
        {COMMON_TEXT.howToPlay}
      </MenuItem>
      <MenuSeparator />
      <MenuItem icon={LogOut} aria-haspopup="dialog" onClick={onLeave}>
        {ROOM_TEXT.leaveGame}
      </MenuItem>
    </MenuDialog>
  )
}

export default RoomGameMenu
