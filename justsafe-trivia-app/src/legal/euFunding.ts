// The EU funding acknowledgement (Grant Agreement 101215174, Art. 17): legal and visibility
// obligations, kept apart from the interface wording (src/i18n/) and from the game
// content. Its translations, when needed, follow the official versions (the EU provides
// the emblem and the statement in each official language); never reworded here.
import euEmblem from '@/assets/eu/funded-by-eu-en.jpg'
import euEmblemTransparent from '@/assets/eu/funded-by-eu-en-transparent.png'

// The official "Funded by the European Union" emblem (GA Art. 17.2), in English: never
// redrawn or recoloured (high contrast must not alter it), shown on white as supplied.
export const EU_EMBLEM = euEmblem
// The same official emblem without a background (supplied by WP8, 2026-12-09), with its
// own white border around the flag, for the page's ground: Home. About keeps the version
// on white.
export const EU_EMBLEM_TRANSPARENT = euEmblemTransparent
export const EU_EMBLEM_ALT = 'Funded by the European Union'

// The funding line (Grant Agreement facts), on Home, the Welcome screen and About.
export const FUNDING_LINE = 'Horizon Europe · Grant Agreement No. 101215174'

// The same facts at their shortest, beside the emblem on one line (phones and tablets:
// Home and the Welcome screen, mobile review 2026-11-24). About keeps the full line and the
// disclaimer.
// On phones its two parts stack, beside the emblem at its legible height (2026-11-25).
export const FUNDING_LINE_SHORT_PARTS = ['Horizon Europe', 'GA 101215174'] as const
export const FUNDING_LINE_SHORT = FUNDING_LINE_SHORT_PARTS.join(' · ')

// GA Art. 17.3 disclaimer, verbatim, with the granting authority named.
export const EU_DISCLAIMER =
  'Funded by the European Union. Views and opinions expressed are however those of the author(s) only and do not necessarily reflect those of the European Union or the European Climate, Infrastructure and Environment Executive Agency (CINEA). Neither the European Union nor the granting authority can be held responsible for them.'
