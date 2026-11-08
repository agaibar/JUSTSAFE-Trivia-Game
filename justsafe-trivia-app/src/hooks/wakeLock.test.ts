import { describe, expect, it } from 'vitest'
import { holdScreenAwake, type WakeLockHost } from '@/hooks/useWakeLock'

const settle = () => new Promise((resolve) => setTimeout(resolve, 0))

// A browser with the Screen Wake Lock API: it counts requests and releases, and can hide
// the page (the browser then drops the lock, as real browsers do).
function fakeHost({ refuse = false } = {}) {
  const listeners = new Set<() => void>()
  let current: { released: boolean; release: () => Promise<void> } | null = null
  const log = { requests: 0, releases: 0 }
  const doc = {
    visibilityState: 'visible' as DocumentVisibilityState,
    addEventListener: (_: string, listener: () => void) => void listeners.add(listener),
    removeEventListener: (_: string, listener: () => void) => void listeners.delete(listener),
  }
  const host = {
    wakeLock: {
      request: async () => {
        log.requests++
        if (refuse) throw new Error('NotAllowedError')
        const sentinel = {
          released: false,
          release: async () => {
            sentinel.released = true
            log.releases++
          },
        }
        current = sentinel
        return sentinel
      },
    },
    document: doc,
  } as unknown as WakeLockHost
  const setVisible = (visible: boolean) => {
    doc.visibilityState = visible ? 'visible' : 'hidden'
    if (!visible && current) current.released = true
    listeners.forEach((listener) => listener())
  }
  return { host, log, setVisible, listeners }
}

describe('keeping the screen awake while playing', () => {
  it('asks for the lock while active and releases it when the game ends', async () => {
    const { host, log, listeners } = fakeHost()
    const stop = holdScreenAwake(host)
    await settle()
    expect(log.requests).toBe(1)
    stop()
    await settle()
    expect(log.releases).toBe(1)
    expect(listeners.size).toBe(0)
  })

  it('asks again when the page is seen again (the browser drops it while hidden)', async () => {
    const { host, log, setVisible } = fakeHost()
    const stop = holdScreenAwake(host)
    await settle()
    setVisible(false)
    await settle()
    expect(log.requests).toBe(1)
    setVisible(true)
    await settle()
    expect(log.requests).toBe(2)
    stop()
  })

  it('does nothing where the browser has no wake lock (e.g. plain HTTP), and survives a refusal', async () => {
    const noApi = { document: fakeHost().host.document } as WakeLockHost
    expect(() => holdScreenAwake(noApi)()).not.toThrow()
    const { host, log } = fakeHost({ refuse: true })
    const stop = holdScreenAwake(host)
    await settle()
    expect(log.requests).toBe(1)
    expect(() => stop()).not.toThrow()
  })
})
