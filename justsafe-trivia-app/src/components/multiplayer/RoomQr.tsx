import { useMemo } from 'react'
import qrcode from 'qrcode-generator'
import { cn } from '@/lib/utils'

type RoomQrProps = {
  // The join link (from the server: the configured frontend address + #join/CODE).
  url: string
  // The accessible name, e.g. "QR code to join room K 7 M 4 R X".
  label: string
  // Size classes added to the default (the lobby: a little smaller beside the code).
  className?: string
}

// Quiet zone around the code, in modules: the standard minimum for reliable scanning.
const QUIET_ZONE = 4

// A plain, high-contrast QR code: dark modules on white whatever the theme (scanners need
// the contrast), square modules, no logo or effects. Medium error correction keeps the
// modules large for scanning from a distance. Drawn as one SVG path, so it stays sharp at
// any size.
function RoomQr({ url, label, className }: RoomQrProps) {
  const { size, path } = useMemo(() => {
    const qr = qrcode(0, 'M')
    qr.addData(url)
    qr.make()
    const count = qr.getModuleCount()
    let d = ''
    for (let row = 0; row < count; row++) {
      for (let col = 0; col < count; col++) {
        if (qr.isDark(row, col)) d += `M${col + QUIET_ZONE} ${row + QUIET_ZONE}h1v1h-1z`
      }
    }
    return { size: count + QUIET_ZONE * 2, path: d }
  }, [url])

  return (
    <svg
      role="img"
      aria-label={label}
      viewBox={`0 0 ${size} ${size}`}
      shapeRendering="crispEdges"
      className={cn('aspect-square w-full max-w-72 rounded-xl border-2 border-input bg-white', className)}
    >
      <path d={path} fill="#000" />
    </svg>
  )
}

export default RoomQr
