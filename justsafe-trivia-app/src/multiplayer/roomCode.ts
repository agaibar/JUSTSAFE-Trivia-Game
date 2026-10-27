// Room codes and join links (MULTIPLAYER_TECHNICAL_DESIGN.md §14.2, C1-1 / C1-2). The
// server creates codes and builds the join link from its configured frontend address;
// this side only reads what a person types or what a link opened.

// The server's alphabet (backend/play/rooms.py): no B/8, I/1, O/0, S/5, Z/2.
export const CODE_ALPHABET = 'ACDEFGHJKLMNPQRTUVWXY234679'
export const CODE_LENGTH = 6

// Case, spaces and dashes do not matter: " k7m-4rx " → "K7M4RX". Null if it cannot be a
// code (wrong length or a character no code uses).
export function normaliseCode(text: string): string | null {
  const code = text.toUpperCase().replace(/[\s-]/g, '')
  if (code.length !== CODE_LENGTH) return null
  return [...code].every((ch) => CODE_ALPHABET.includes(ch)) ? code : null
}

// The join link opens the app at #join/<CODE> (a fragment, like the account email links).
const JOIN_LINK = /^#join\/([A-Za-z0-9-]{1,12})\/?$/

export function parseJoinLink(hash: string): string | null {
  const match = JOIN_LINK.exec(hash)
  return match ? normaliseCode(match[1]) : null
}

// Read one character at a time by screen readers and speech: "K 7 M 4 R X".
export const spokenCode = (code: string) => [...code].join(' ')
