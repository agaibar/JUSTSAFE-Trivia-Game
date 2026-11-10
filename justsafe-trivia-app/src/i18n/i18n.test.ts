import { describe, expect, it } from 'vitest'
import { applyDocumentLanguage, AVAILABLE_LOCALES, DEFAULT_LOCALE, isLocale, SUPPORTED_LOCALES } from '@/i18n/locale'
import { plural } from '@/i18n/plural'

describe('locales', () => {
  it('English, Greek and Slovak are supported; only English is available now', () => {
    expect(SUPPORTED_LOCALES).toEqual(['en', 'el', 'sk'])
    expect(AVAILABLE_LOCALES).toEqual(['en'])
    expect(DEFAULT_LOCALE).toBe('en')
    expect(isLocale('sk')).toBe(true)
    expect(isLocale('es')).toBe(false)
    expect(isLocale(undefined)).toBe(false)
  })

  it('sets the document language, which the voice follows', () => {
    const doc = { documentElement: { lang: 'en' } } as Pick<Document, 'documentElement'>
    applyDocumentLanguage('el', doc)
    expect(doc.documentElement.lang).toBe('el')
  })
})

describe('plural', () => {
  const seconds = { one: '{n} second', other: '{n} seconds' }

  it('English: one and other', () => {
    expect(plural('en', 1, seconds)).toBe('1 second')
    expect(plural('en', 0, seconds)).toBe('0 seconds')
    expect(plural('en', 5, seconds)).toBe('5 seconds')
  })

  it('Slovak: one, few (2–4) and other', () => {
    const forms = { one: '{n} sekunda', few: '{n} sekundy', other: '{n} sekúnd' }
    expect(plural('sk', 1, forms)).toBe('1 sekunda')
    expect(plural('sk', 3, forms)).toBe('3 sekundy')
    expect(plural('sk', 5, forms)).toBe('5 sekúnd')
  })

  it('a missing form falls back to "other"', () => {
    expect(plural('sk', 3, { other: '{n} s' })).toBe('3 s')
  })
})
