// The time left to answer, in words — the same on every mode (the clock is the server's
// on several devices, this device's otherwise).

export const TIME_UP_TEXT = 'Time is up'

export function timeLeftText(seconds: number): string {
  if (seconds <= 0) return TIME_UP_TEXT
  return seconds === 1 ? '1 second left' : `${seconds} seconds left`
}

// The last seconds (2026-12-15): the time left stands out — the existing orange "learning"
// colours and a gentle pulse (none with reduced motion). Above them nothing changes.
export const RUNNING_OUT_SECONDS = 10

export function isRunningOut(seconds: number | null): boolean {
  return seconds !== null && seconds <= RUNNING_OUT_SECONDS
}

// Screen readers hear the time left only at these moments, never every second.
export const TIME_ANNOUNCEMENTS = [30, 10, 5] as const

// What the live region holds for screen readers: the time left at a threshold, else
// nothing (emptying a live region is not announced). A threshold skipped, e.g. by a device
// asleep, is not said.
export function timeAnnouncement(seconds: number | null): string {
  return seconds !== null && (TIME_ANNOUNCEMENTS as readonly number[]).includes(seconds) ? timeLeftText(seconds) : ''
}
