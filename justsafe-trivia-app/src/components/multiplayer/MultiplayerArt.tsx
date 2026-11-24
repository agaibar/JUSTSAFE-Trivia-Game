import type { ReactNode } from 'react'

// The two ways to play together, drawn in the game's own language (2026-11-24): ink
// outlines, the players' four colours, the board's dotted path with its stops and the
// Kit's gold core — as in the Trivia mark. Decorative: the words beside say it all.

const INK = 'var(--ink)'
const PLAYERS = ['var(--player-blue)', 'var(--player-green)', 'var(--player-pink)', 'var(--player-purple)']

// A device: a rounded screen with its hard ink edge below (as the game's cards).
function Device({ x, y, w, h, children }: { x: number; y: number; w: number; h: number; children?: ReactNode }) {
  return (
    <g>
      <rect x={x + 2} y={y + 2.5} width={w} height={h} rx="4" fill={INK} />
      <rect x={x} y={y} width={w} height={h} rx="4" fill="var(--card)" stroke={INK} strokeWidth="2" />
      {children}
    </g>
  )
}

function Player({ cx, cy, color, r = 6.5 }: { cx: number; cy: number; color: string; r?: number }) {
  return <circle cx={cx} cy={cy} r={r} fill={color} stroke={INK} strokeWidth="2" />
}

// One device: one screen in the middle, the players round it, the turn passing from one to
// the next along the board's path.
export function OneDeviceArt() {
  const seats: [number, number][] = [
    [46, 18],
    [114, 18],
    [114, 54],
    [46, 54],
  ]
  return (
    <svg aria-hidden="true" viewBox="32 3 96 64" className="h-full w-auto max-w-full">
      {/* The path round the table, with its stops. */}
      <ellipse cx="80" cy="36" rx="44" ry="22" fill="none" stroke={INK} strokeWidth="2" strokeDasharray="1 5" strokeLinecap="round" />
      <Device x={66} y={16} w={28} h={40}>
        {/* On the screen, the die: whoever holds the device rolls. */}
        <rect x="72.5" y="28" width="15" height="15" rx="3" fill="var(--card)" stroke={INK} strokeWidth="1.6" />
        <circle cx="76.3" cy="31.8" r="1.4" fill={INK} />
        <circle cx="80" cy="35.5" r="1.4" fill={INK} />
        <circle cx="83.7" cy="39.2" r="1.4" fill={INK} />
      </Device>
      {seats.map(([cx, cy], i) => (
        <Player key={i} cx={cx} cy={cy} color={PLAYERS[i]} />
      ))}
      {/* The turn passing on: an arrow along the path. */}
      <path d="M58 13 Q 80 6 102 13" fill="none" stroke={INK} strokeWidth="2" strokeLinecap="round" />
      <path d="M97 9.5 L 102.5 13 L 96.5 15.5" fill="none" stroke={INK} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  )
}

// Multiple devices: each player on their own screen, every screen joined to the room in
// the middle (the Kit's gold core).
export function MultipleDevicesArt() {
  const screens: [number, number][] = [
    [14, 8],
    [128, 8],
    [14, 38],
    [128, 38],
  ]
  return (
    <svg aria-hidden="true" viewBox="8 4 146 66" className="h-full w-auto max-w-full">
      {screens.map(([x, y], i) => (
        <path
          key={`link-${i}`}
          d={`M${x < 80 ? x + 18 : x} ${y + 13} L 80 36`}
          fill="none"
          stroke={INK}
          strokeWidth="2"
          strokeDasharray="1 5"
          strokeLinecap="round"
        />
      ))}
      {screens.map(([x, y], i) => (
        <Device key={i} x={x} y={y} w={18} h={26}>
          <Player cx={x + 9} cy={y + 13} color={PLAYERS[i]} r={5} />
        </Device>
      ))}
      {/* The room: the gold core, with its flag. */}
      <circle cx="80" cy="36" r="10" fill="var(--ochre)" stroke={INK} strokeWidth="2" />
      <path d="M78 41 V 30.5 L 85 33 L 78 35.5" fill="var(--card)" stroke={INK} strokeWidth="1.6" strokeLinejoin="round" />
    </svg>
  )
}
