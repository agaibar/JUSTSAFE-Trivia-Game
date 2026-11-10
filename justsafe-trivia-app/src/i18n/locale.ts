// The languages of the interface. Three layers are kept apart and translated separately:
// 1. interface text — the app's own wording, in the *Text.ts modules next to each part of
//    the app (appText, quizText, triviaText, lobbyText, accountText, accessibilityText…);
// 2. game content — questions, answers, explanations, categories and the Kit, from the
//    question bank (src/content/), translated with the bank itself;
// 3. legal text — the Privacy Notice and the EU funding acknowledgement (src/legal/),
//    written and versioned by the project's legal and data-protection review.
//
// Only English exists today. Greek (Chios) and Slovak (Žilina) are the Demo 4 pilots'
// languages: when their translations arrive, each text module gains `el` and `sk`
// dictionaries of the same shape as its English one (TypeScript then requires every
// entry), and the active locale chooses among them. Until then nothing reads it but the
// document's language (which the voice follows).

export const SUPPORTED_LOCALES = ['en', 'el', 'sk'] as const
export type Locale = (typeof SUPPORTED_LOCALES)[number]

// The languages that can be shown now: those with a complete interface translation.
export const AVAILABLE_LOCALES: readonly Locale[] = ['en']
export const DEFAULT_LOCALE: Locale = 'en'

export const isLocale = (value: unknown): value is Locale =>
  typeof value === 'string' && (SUPPORTED_LOCALES as readonly string[]).includes(value)

// The page's language: screen readers and the read-aloud voice (speech.ts reads
// <html lang>) follow it.
export function applyDocumentLanguage(locale: Locale, doc: Pick<Document, 'documentElement'> = document) {
  doc.documentElement.lang = locale
}
