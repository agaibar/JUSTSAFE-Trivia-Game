// Plural forms by language rules (Intl.PluralRules), for the translations to come:
// English has "one" and "other"; Slovak also "few" (2–4) and "many" (fractions); Greek
// "one" and "other". A text gives the forms its language needs; "other" is always there.
import type { Locale } from '@/i18n/locale'

export type PluralForms = Partial<Record<Intl.LDMLPluralRule, string>> & { other: string }

const rules = new Map<Locale, Intl.PluralRules>()

function rulesFor(locale: Locale): Intl.PluralRules {
  let found = rules.get(locale)
  if (!found) {
    found = new Intl.PluralRules(locale)
    rules.set(locale, found)
  }
  return found
}

// The form for `count`, with "{n}" replaced by the number:
// plural('en', 3, { one: '{n} second', other: '{n} seconds' }) → "3 seconds".
export function plural(locale: Locale, count: number, forms: PluralForms): string {
  const form = forms[rulesFor(locale).select(count)] ?? forms.other
  return form.replaceAll('{n}', String(count))
}
