import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { createUpdateStore, type WorkerHost } from '@/pwa/serviceWorker'

function fakeWorker() {
  const listeners: Record<string, (() => void)[]> = {}
  const worker: WorkerHost & { emit: (type: string) => void } = {
    register: vi.fn(() => Promise.resolve()),
    update: vi.fn(() => Promise.resolve()),
    messageSkipWaiting: vi.fn(),
    addEventListener: (type, listener) => {
      ;(listeners[type] ??= []).push(listener)
    },
    emit: (type) => listeners[type]?.forEach((l) => l()),
  }
  return worker
}

function fakePage() {
  let onVisibility: (() => void) | undefined
  const page = {
    visibilityState: 'visible' as DocumentVisibilityState,
    addEventListener: (_type: string, listener: () => void) => {
      onVisibility = listener
    },
    show: () => {
      page.visibilityState = 'visible'
      onVisibility?.()
    },
  }
  return page
}

describe('app updates', () => {
  beforeEach(() => vi.useFakeTimers())
  afterEach(() => vi.useRealTimers())

  it('a new version is offered once it is waiting, never applied by itself', async () => {
    const store = createUpdateStore()
    const worker = fakeWorker()
    const reload = vi.fn()
    await store.start(worker, reload, fakePage() as unknown as Document)
    expect(worker.register).toHaveBeenCalledOnce()
    expect(store.getSnapshot()).toBe(false)

    worker.emit('waiting')
    expect(store.getSnapshot()).toBe(true)
    expect(worker.messageSkipWaiting).not.toHaveBeenCalled()
    expect(reload).not.toHaveBeenCalled()
  })

  it('Update hands over to the new version, then reloads', async () => {
    const store = createUpdateStore()
    const worker = fakeWorker()
    const reload = vi.fn()
    await store.start(worker, reload, fakePage() as unknown as Document)
    worker.emit('waiting')
    store.applyUpdate()
    expect(worker.messageSkipWaiting).toHaveBeenCalledOnce()
    expect(reload).not.toHaveBeenCalled()
    worker.emit('controlling')
    expect(reload).toHaveBeenCalledOnce()
  })

  it('another tab taking the new version does not reload this one', async () => {
    const store = createUpdateStore()
    const worker = fakeWorker()
    const reload = vi.fn()
    await store.start(worker, reload, fakePage() as unknown as Document)
    worker.emit('controlling')
    expect(reload).not.toHaveBeenCalled()
  })

  it('looks for a new version when the app is seen again and every hour', async () => {
    const store = createUpdateStore()
    const worker = fakeWorker()
    const page = fakePage()
    await store.start(worker, vi.fn(), page as unknown as Document)
    page.show()
    expect(worker.update).toHaveBeenCalledTimes(1)
    vi.advanceTimersByTime(60 * 60 * 1000)
    expect(worker.update).toHaveBeenCalledTimes(2)
  })

  it('a refused registration leaves the app working', async () => {
    const store = createUpdateStore()
    const worker = fakeWorker()
    worker.register = vi.fn(() => Promise.reject(new Error('insecure')))
    await expect(store.start(worker, vi.fn(), fakePage() as unknown as Document)).resolves.toBeUndefined()
    expect(store.getSnapshot()).toBe(false)
  })

  it('Update before any worker does nothing', () => {
    expect(() => createUpdateStore().applyUpdate()).not.toThrow()
  })
})
