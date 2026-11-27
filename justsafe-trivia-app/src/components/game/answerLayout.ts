// How a question's answers are laid out, the same on both screens that offer them: the
// active player's choices (AnswerChoices) and the other devices' view (QuestionView's
// WatchedChoices), 2026-11-26. Their letters: OPTION_LETTERS (types/question.ts).

// Four answers: one column on phones and with larger text, two side by side from 768px at
// the standard text size (the validated 2 × 2). Two or three answers (True / False and
// Yes / No too): always one under the other; from 768px no wider than a comfortable tile,
// and on a desktop (from 1024px, 2026-11-27) across the whole tray, up to the Listen
// button's edge.
// Each row as tall as its own taller answer: a long answer grows its tile, never a scroll.
export function answerGridClass(optionCount: number): string {
  const columns =
    optionCount === 4 ? 'md:standard-text:grid-cols-2' : 'md:standard-text:max-w-3xl lg:standard-text:max-w-none'
  return `grid grid-cols-[minmax(0,1fr)] gap-3 max-sm:gap-2.5 large-text:gap-y-4 ${columns}`
}

// Three answers on a short desktop window (from 1024px wide, up to 50rem high) at the
// standard text size, 2026-11-27: three long answers one under the other are the tallest
// case, so a little less air — never a smaller text or a fixed height. The tiles' padding
// and the gap between them as on a phone (AnswerOption), and a tighter gap above (under the
// instruction) and below (above Confirm). Two and four answers, phones and tablets, taller
// windows and larger text: unchanged (empty classes).
export function threeAnswerSpacing(optionCount: number): { stack: string; grid: string; tile: string } {
  if (optionCount !== 3) return { stack: '', grid: '', tile: '' }
  return {
    stack: 'h-short:lg:standard-text:gap-2',
    grid: 'h-short:lg:standard-text:gap-y-2.5',
    tile: 'h-short:lg:standard-text:py-1.5',
  }
}
