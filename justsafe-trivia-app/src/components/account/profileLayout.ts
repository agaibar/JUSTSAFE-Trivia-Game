// The Profile's page in the wide dialog (2026-11-20): one column on phones and tablets.
// From 1024px, a third + two thirds: who you are on the left, with the account under it
// (its line on top separating them); your statistics on the right (Trivia beside the
// Quiz), and under them your recent games — so the page is seen at once. The reading
// order stays: who you are, statistics, recent games, account. Three rows, so each side
// flows on its own: who you are (row 1) and the statistics (rows 1–2); the account
// (rows 2–3) and the recent games (row 3).
export const PROFILE_GRID =
  'flex flex-col gap-10 lg:grid lg:grid-cols-3 lg:grid-rows-[auto_auto_1fr] lg:items-start lg:gap-x-10 lg:gap-y-4'
export const PROFILE_AREA = {
  identity: 'min-w-0 lg:col-start-1 lg:row-start-1',
  statistics: 'min-w-0 lg:col-span-2 lg:col-start-2 lg:row-span-2 lg:row-start-1',
  recent: 'min-w-0 lg:col-span-2 lg:col-start-2 lg:row-start-3',
  account: 'min-w-0 lg:col-start-1 lg:row-span-2 lg:row-start-2',
} as const
