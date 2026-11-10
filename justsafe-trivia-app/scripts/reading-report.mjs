// How long the automatic reading of each question lasts, at every reading speed, against
// the times per question (`npm run reading-report`). For the decision on voice + timer
// with the definitive bank (TECHNICAL_PREPARATION_2026-11.md): run it on the real bank
// once imported. Estimates only (src/core/readingTime.ts: provisional constants).
//
//   npm run reading-report                 the bank in src/content/questions
//   npm run reading-report -- --dev        the development questions (src/content-dev)
//   npm run reading-report -- --dir <path> any folder of question JSON files
//
// What is measured is what the game reads (speechText.ts), in three cases:
// - question: a Trivia question ("Question N.", the prompt, the four options);
// - first: the round's first question, which adds the answering instruction;
// - final: the final Kit question with several players ("Player 4's turn. Final question.").
import { readdir, readFile } from 'node:fs/promises'
import { join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { createServer } from 'vite'

const appRoot = fileURLToPath(new URL('..', import.meta.url))
const args = process.argv.slice(2)
const dirArg = args.indexOf('--dir')
const bankDir =
  dirArg >= 0
    ? resolve(args[dirArg + 1])
    : join(appRoot, 'src', args.includes('--dev') ? 'content-dev' : 'content', 'questions')

// Vite loads the app's own TypeScript modules (with the "@/" paths), as the game uses them.
const vite = await createServer({
  root: appRoot,
  configFile: false,
  logLevel: 'error',
  resolve: { alias: { '@': join(appRoot, 'src') } },
  server: { middlewareMode: true, hmr: false },
  appType: 'custom',
})
try {
  const load = (path) => vite.ssrLoadModule(path)
  const { questionSpeech } = await load('/src/accessibility/speechText.ts')
  const { SPEECH_RATES } = await load('/src/accessibility/speech.ts')
  const { QUESTION_TEXT } = await load('/src/components/game/gameText.ts')
  const { turnLabel } = await load('/src/components/quiz/quizText.ts')
  const { FINAL_QUESTION_LABEL } = await load('/src/components/trivia/triviaText.ts')
  const { TIME_PER_QUESTION_OPTIONS } = await load('/src/types/quiz.ts')
  const { estimateReadingSeconds, summarizeReadings } = await load('/src/core/readingTime.ts')

  const files = (await readdir(bankDir)).filter((f) => f.endsWith('.json'))
  const questions = (await Promise.all(files.map(async (f) => JSON.parse(await readFile(join(bankDir, f), 'utf8'))))).flat()
  if (questions.length === 0) throw new Error(`No questions in ${bankDir}`)

  const cases = {
    question: (q) => questionSpeech(q, 2, undefined),
    first: (q) => questionSpeech(q, 1, undefined, QUESTION_TEXT.instruction),
    final: (q) => [`${turnLabel('Player 4')}. ${FINAL_QUESTION_LABEL}.`, ...questionSpeech(q, 2, undefined)],
  }
  const limits = TIME_PER_QUESTION_OPTIONS.filter((t) => t !== null)
  const s = (n) => `${n.toFixed(1)} s`

  console.log(`Reading report · ${questions.length} questions · ${bankDir}`)
  console.log('Estimated reading time of the question and its options (provisional voice constants).\n')
  for (const [name, chunksOf] of Object.entries(cases)) {
    console.log(`== ${name}`)
    const rows = Object.entries(SPEECH_RATES).map(([label, rate]) => {
      const summary = summarizeReadings(
        questions.map((q) => estimateReadingSeconds(chunksOf(q), rate)),
        limits,
      )
      const over = Object.fromEntries(limits.map((l) => [`> ${l} s`, summary.over[l]]))
      return { speed: `${rate}× ${label}`, max: s(summary.max), p50: s(summary.p50), p90: s(summary.p90), p95: s(summary.p95), ...over }
    })
    console.table(rows)
  }

  const slowest = Math.min(...Object.values(SPEECH_RATES))
  const longest = questions
    .map((q) => ({ id: q.id, seconds: estimateReadingSeconds(cases.final(q), slowest) }))
    .sort((a, b) => b.seconds - a.seconds)
    .slice(0, 10)
  console.log(`== longest final-question readings at ${slowest}×`)
  console.table(longest.map(({ id, seconds }) => ({ id, reading: s(seconds) })))
} finally {
  await vite.close()
}
