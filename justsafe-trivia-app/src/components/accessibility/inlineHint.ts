// A short hint on its legend's row (large screens), instead of a line of its own: the
// set-ups fit lower windows without smaller text (2026-11-20). The legend is floated
// only so that it becomes an ordinary child of the fieldset (a floated legend is not
// drawn in the border), which can then sit on a row with the hint; the fieldset keeps
// its name through aria-labelledby. Where the row is too narrow, the hint wraps under.
export const INLINE_HINT = {
  fieldset: 'lg:flex-row lg:flex-wrap lg:items-baseline lg:gap-x-3',
  legend: 'lg:float-left',
  hint: 'min-w-0',
  content: 'lg:basis-full',
} as const
