import { describe, expect, it, vi } from 'vitest'
import { createSpeechController, type SpeechProvider } from '@/accessibility/speech'

// Records what the provider is asked to do; readings end only when finish() is called.
function fakeProvider(supported = true) {
  const pending: (() => void)[] = []
  const provider: SpeechProvider & { spoken: string[][]; cancels: number; finish: () => void } = {
    spoken: [],
    cancels: 0,
    isSupported: () => supported,
    speak(chunks, _options, onEnd) {
      provider.spoken.push(chunks)
      pending.push(onEnd)
    },
    cancel() {
      provider.cancels++
    },
    prime: vi.fn(),
    finish: () => pending.shift()?.(),
  }
  return provider
}

const RATE = { rate: 1 }

describe('speech controller', () => {
  it('reads and returns to idle when the reading ends', () => {
    const provider = fakeProvider()
    const speech = createSpeechController(provider)
    speech.speak('question', ['Question 1 of 5.', 'Prompt'], RATE)
    expect(speech.getState()).toEqual({ speaking: true, source: 'question' })
    provider.finish()
    expect(speech.getState()).toEqual({ speaking: false, source: null })
  })

  it('never keeps two readings: a new one cancels the previous and starts over', () => {
    const provider = fakeProvider()
    const speech = createSpeechController(provider)
    speech.speak('question', ['first'], RATE)
    speech.speak('question', ['again'], RATE)
    expect(provider.cancels).toBe(2) // before each reading
    expect(provider.spoken).toEqual([['first'], ['again']])
    // The cancelled reading's late end event must not end the new one.
    provider.finish()
    expect(speech.getState()).toEqual({ speaking: true, source: 'question' })
    provider.finish()
    expect(speech.getState().speaking).toBe(false)
  })

  it('stop() cancels the active reading; stop(source) only that source', () => {
    const provider = fakeProvider()
    const speech = createSpeechController(provider)
    speech.speak('remember', ['Remember'], RATE)
    speech.stop('question')
    expect(speech.getState().speaking).toBe(true)
    speech.stop()
    expect(speech.getState().speaking).toBe(false)
    expect(provider.cancels).toBe(2)
  })

  it('notifies subscribers on start and end', () => {
    const provider = fakeProvider()
    const speech = createSpeechController(provider)
    const listener = vi.fn()
    const unsubscribe = speech.subscribe(listener)
    speech.speak('question', ['x'], RATE)
    provider.finish()
    expect(listener).toHaveBeenCalledTimes(2)
    unsubscribe()
    speech.speak('question', ['x'], RATE)
    expect(listener).toHaveBeenCalledTimes(2)
  })

  it('interrupt() stops a reading; resume() notifies the current screen once per call', () => {
    const provider = fakeProvider()
    const speech = createSpeechController(provider)
    const onResume = vi.fn()
    const unsubscribe = speech.onResume(onResume)
    speech.speak('question', ['x'], RATE)
    speech.interrupt()
    expect(speech.getState().speaking).toBe(false)
    speech.resume()
    expect(onResume).toHaveBeenCalledTimes(1)
    unsubscribe()
    speech.resume()
    expect(onResume).toHaveBeenCalledTimes(1)
  })

  it('does nothing when speech is not supported', () => {
    const provider = fakeProvider(false)
    const speech = createSpeechController(provider)
    speech.speak('question', ['x'], RATE)
    expect(provider.spoken).toEqual([])
    expect(speech.getState().speaking).toBe(false)
  })
})
