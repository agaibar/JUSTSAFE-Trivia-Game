import type { Feedback } from '@/types/question'

// "Why" in Read more, below "Remember" (2026-11-30). In the question bank, Remember is a
// sentence of the explanation itself (usually its first), so Why is the explanation
// without that sentence: the two complement each other and nothing is said twice. Every
// other word of the explanation is kept, in its order. A Remember written apart from the
// explanation leaves the explanation whole. Empty when the explanation is only the
// Remember sentence: then there is no Why to show.
export function whyText({ explanation, takeaway }: Feedback): string {
  const at = takeaway ? explanation.indexOf(takeaway) : -1
  if (at < 0) return explanation
  return `${explanation.slice(0, at)} ${explanation.slice(at + takeaway.length)}`.replace(/\s+/g, ' ').trim()
}
