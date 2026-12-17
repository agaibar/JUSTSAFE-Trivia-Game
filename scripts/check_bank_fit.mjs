// Fit check of the question bank in the real app, with the app's own components and CSS
// (2026-12-17). Not part of the app or its tests: a tool for bank revisions.
//
// For each configuration (viewport, text size, players, number of answers) it plays to the
// question and to its learning state (right and wrong answer) on the running dev server, then
// puts every question of the bank with that many answers into the same screen (its texts
// swapped in the DOM: the layout depends on the number of answers and the text size, never on
// the texts' length — src/components/game/answerLayout.ts) and measures: horizontal overflow,
// bank text clipped or beyond the edge, answers overlapping, vertical scroll, and whether
// Confirm / Next is in view. A screenshot of the most demanding question of each screen.
//
// Needs the dev server (npm run dev, localhost:5199) and playwright-core with Microsoft Edge,
// installed OUTSIDE the project (no dependency of the app):
//   mkdir %TEMP%\bankfit && cd %TEMP%\bankfit && npm init -y && npm i playwright-core
//   set PLAYWRIGHT_DIR=%TEMP%\bankfit
//   node scripts/check_bank_fit.mjs <results.json> [config regex, e.g. "^phone-standard"]
// Screenshots go to <results.json>'s folder, under fit/.
import { createRequire } from 'node:module'
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { dirname, join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
const { chromium } = createRequire(join(resolve(process.env.PLAYWRIGHT_DIR ?? '.'), 'noop.js'))('playwright-core')

const APP = join(dirname(fileURLToPath(import.meta.url)), '..', 'justsafe-trivia-app', 'src', 'content') + '/'
const CATS = ['climate-science', 'extreme-weather', 'climate-justice', 'disinformation']
const bank = CATS.flatMap((c) => JSON.parse(readFileSync(`${APP}questions/${c}.json`, 'utf8')))
const [outFile, filter] = process.argv.slice(2)
if (!outFile) throw new Error('usage: node scripts/check_bank_fit.mjs <results.json> [config regex]')
const SHOTS = join(dirname(resolve(outFile)), 'fit') + '/'
mkdirSync(SHOTS, { recursive: true })

const VIEWPORTS = { phone: [390, 844], small: [360, 740], landscape: [844, 390], desktop: [1280, 720] }
const configs = []
for (const text of ['standard', 'large', 'extra-large']) for (const players of [1, 2, 3, 4]) configs.push({ vp: 'phone', text, players })
for (const vp of ['small', 'landscape', 'desktop'])
  for (const text of ['standard', 'extra-large']) for (const players of [1, 4]) configs.push({ vp, text, players })

// The bank served to the app for one run: only questions with `n` answers, in every category.
function servedBank(n, category) {
  return bank
    .filter((q) => q.options.length === n)
    .map((q) => ({ ...q, id: `${q.id}-${category}`, categoryId: category, difficulty: 'basic' }))
}

const browser = await chromium.launch({ channel: 'msedge', headless: true })

async function reach(cfg, n, answer) {
  const [w, h] = VIEWPORTS[cfg.vp]
  const mobile = w < 1024
  const ctx = await browser.newContext({ viewport: { width: w, height: h }, isMobile: mobile, hasTouch: mobile })
  await ctx.route('**/*', (r) => (r.request().url().startsWith('http://localhost:5199/') ? r.continue() : r.abort()))
  await ctx.route(/\/src\/content\/questions\/([a-z-]+)\.json/, (route) => {
    const category = route.request().url().match(/questions\/([a-z-]+)\.json/)[1]
    route.fulfill({ contentType: 'text/javascript', body: `export default ${JSON.stringify(servedBank(n, category))}` })
  })
  await ctx.addInitScript((textSize) => {
    sessionStorage.setItem('justsafe.entry', 'shown')
    localStorage.setItem('justsafe.accessibility', JSON.stringify({ version: 1, settings: { textSize, rollAutoContinue: false, gameSounds: false } }))
  }, cfg.text)
  const page = await ctx.newPage()
  const btn = (name) => page.getByRole('button', { name, exact: true }).first()
  await page.goto('http://localhost:5199/')
  await page.waitForSelector('main')
  if (cfg.players === 1) await btn('Single Player').click()
  else {
    await btn('Multiplayer').click()
    await page.getByText('One device', { exact: true }).first().click()
    await page.getByRole('radio', { name: String(cfg.players), exact: true }).check({ force: true })
    const names = ['Ana', 'Bernardo', 'Carla', 'Dimitrios']
    for (let i = 0; i < cfg.players; i++) await page.getByRole('textbox').nth(i).fill(names[i])
  }
  // A time per question (60 s): the timer is on screen, the busiest header.
  const slider = page.locator('input[type="range"]').first()
  await slider.focus()
  await page.keyboard.press('End')
  await page.keyboard.press('ArrowLeft')
  await btn('Start Trivia').click()
  await btn('Start game').click()
  for (let step = 0; step < 40; step++) {
    await page.waitForTimeout(300)
    if (await btn('Confirm answer').isVisible().catch(() => false)) break
    if (await btn('Confirm category').isVisible().catch(() => false)) {
      await page.locator('input[type="radio"]').first().check({ force: true })
      await btn('Confirm category').click()
      continue
    }
    for (const name of ['Roll', 'Continue']) {
      if (await btn(name).isVisible().catch(() => false)) {
        await btn(name).click()
        await page.waitForTimeout(name === 'Roll' ? 2600 : 200)
        break
      }
    }
  }
  const current = await currentQuestion(page)
  if (answer) {
    const pick = answer === 'right' ? current.correctOptionId : current.options.find((o) => o.id !== current.correctOptionId).id
    const text = current.options.find((o) => o.id === pick).text
    const radios = page.locator('main input[type="radio"]')
    for (let i = 0; i < (await radios.count()); i++) {
      const label = await radios.nth(i).evaluate((el) => (el.closest('label') ?? el.parentElement).innerText)
      if (label.includes(text)) await radios.nth(i).check({ force: true })
    }
    await btn('Confirm answer').click()
    await page.waitForTimeout(1500)
    // The Kit's spotlight after a right answer: wait until it has gone.
    await page.waitForTimeout(answer === 'right' ? 3500 : 300)
  }
  await page.evaluate(() => window.scrollTo(0, 0))
  return { ctx, page, current, picked: answer }
}

async function currentQuestion(page) {
  const heading = [await page.locator('main').innerText()]
  const q = bank
    .filter((x) => heading.some((h) => h.includes(x.prompt)))
    .sort((a, b) => b.prompt.length - a.prompt.length)[0]
  if (!q) throw new Error('current question not found')
  return q
}

// The texts to swap: old → new, by role (the right answer to the right answer, the answer
// picked wrong to the new question's longest wrong one, the rest in order).
function mapping(old, next, picked) {
  const map = [[old.prompt, next.prompt], [old.feedback.takeaway, next.feedback.takeaway]]
  const oldRight = old.options.find((o) => o.id === old.correctOptionId)
  const newRight = next.options.find((o) => o.id === next.correctOptionId)
  const oldWrong = old.options.filter((o) => o !== oldRight)
  const newWrong = next.options.filter((o) => o !== newRight).sort((a, b) => b.text.length - a.text.length)
  if (picked === 'wrong') {
    const pickedIdx = 0 // reach() picks the first wrong option
    const ordered = [oldWrong[pickedIdx], ...oldWrong.filter((_, i) => i !== pickedIdx)]
    ordered.forEach((o, i) => map.push([o.text, newWrong[i].text]))
  } else oldWrong.forEach((o, i) => map.push([o.text, newWrong[i].text]))
  map.push([oldRight.text, newRight.text])
  return map
}

// In the page: swap texts (current → wanted), then measure.
const MEASURE = ({ pairs, action }) => {
  const bankTexts = pairs.map(([, to]) => to)
  const main = document.querySelector('main')
  const walker = document.createTreeWalker(main, NodeFilter.SHOW_TEXT)
  const nodes = []
  while (walker.nextNode()) nodes.push(walker.currentNode)
  const memo = window.__fitMemo ?? (window.__fitMemo = new Map())
  for (const node of nodes) {
    const original = memo.get(node) ?? node.data
    memo.set(node, original)
    const hit = pairs.find(([from]) => from === original)
    if (hit) node.data = hit[1]
  }
  window.scrollTo(0, 0)
  const vw = innerWidth
  const vh = innerHeight
  const problems = []
  const isVisible = (el) => {
    const s = getComputedStyle(el)
    return s.visibility !== 'hidden' && s.display !== 'none' && !el.closest('.sr-only') && el.getClientRects().length > 0
  }
  for (const el of main.querySelectorAll('*')) {
    if (!isVisible(el) || !el.textContent.trim()) continue
    const s = getComputedStyle(el)
    const clips = /hidden|clip/.test(s.overflowX + s.overflowY) || s.textOverflow === 'ellipsis' || s.webkitLineClamp !== 'none'
    if (clips && (el.scrollWidth > el.clientWidth + 1 || el.scrollHeight > el.clientHeight + 1)) {
      // Player names may end in "…" by design; anything else clipped is a problem.
      // Only the bank's own texts (fixed interface texts are the same for every question).
      if (bankTexts.some((t) => el.textContent.includes(t))) problems.push('clipped: ' + el.textContent.trim().slice(0, 50))
    }
    const r = el.getBoundingClientRect()
    if (r.right > vw + 1 && el.children.length === 0 && bankTexts.some((t) => el.textContent.includes(t))) problems.push('beyond the right edge: ' + el.textContent.trim().slice(0, 40))
  }
  // Answer tiles never on top of one another.
  const tiles = [...main.querySelectorAll('input[type="radio"]')].map((i) => (i.closest('label') ?? i.parentElement).getBoundingClientRect())
  for (let i = 0; i < tiles.length; i++)
    for (let j = i + 1; j < tiles.length; j++) {
      const a = tiles[i], b = tiles[j]
      if (a.left < b.right - 1 && b.left < a.right - 1 && a.top < b.bottom - 1 && b.top < a.bottom - 1) problems.push('answers overlap')
    }
  const button = [...main.querySelectorAll('button')].find((b) => action.includes(b.textContent.trim()) && isVisible(b))
  const br = button?.getBoundingClientRect()
  return {
    overflowX: document.documentElement.scrollWidth > vw,
    vScroll: Math.max(0, document.documentElement.scrollHeight - vh),
    actionInView: br ? br.top >= 0 && br.bottom <= vh + 1 : null,
    problems,
  }
}

const results = []
const perq = []
for (const cfg of configs) {
  const name = `${cfg.vp}-${cfg.text}-p${cfg.players}`
  if (filter && !new RegExp(filter).test(name)) continue
  for (const n of [2, 3, 4]) {
    const questions = bank.filter((q) => q.options.length === n)
    for (const phase of ['question', 'right', 'wrong']) {
      // The question is measured in the "wrong" run before it answers; right and wrong after.
      if (phase === 'question') continue
      let run
      try {
        run = await reach(cfg, n, null)
      } catch (e) {
        results.push({ cfg: name, n, phase, error: String(e).slice(0, 200) })
        continue
      }
      // 1) the open question
      const phases = phase === 'right' ? [['question', null]] : []
      phases.push([phase, phase])
      let state = run
      for (const [label, answer] of phases) {
        if (answer) {
          await state.ctx.close()
          try {
            state = await reach(cfg, n, answer)
          } catch (e) {
            console.log(JSON.stringify({ cfg: name, n, phase: label, error: String(e).slice(0, 120) }))
            state = null
            break
          }
        }
        const action = label === 'question' ? ['Confirm answer'] : ['Next question', 'Next turn', 'Roll again', 'Go to final question', 'See results']
        const worst = { vScroll: -1 }
        let counts = { overflowX: 0, problems: 0, actionHidden: 0, scrolls: 0 }
        const examples = []
        for (const q of questions) {
          const m = await state.page.evaluate(MEASURE, { pairs: mapping(state.current, q, answer), action })
          if (m.overflowX) counts.overflowX++
          if (m.problems.length) {
            counts.problems++
            if (examples.length < 5) examples.push({ id: q.id, problems: m.problems.slice(0, 3) })
          }
          if (m.actionInView === false) counts.actionHidden++
          if (m.vScroll > 0) counts.scrolls++
          if (m.vScroll > worst.vScroll) Object.assign(worst, { id: q.id, vScroll: m.vScroll })
          if (process.env.PERQ) perq.push({ cfg: name, n, phase: label, id: q.id, vScroll: m.vScroll, actionInView: m.actionInView })
        }
        // A picture of the most demanding question of this screen.
        const q = questions.find((x) => x.id === worst.id)
        await state.page.evaluate(MEASURE, { pairs: mapping(state.current, q, answer), action })
        await state.page.screenshot({ path: `${SHOTS}${name}-n${n}-${label}-${worst.id}.png`, fullPage: true })
        const r = { cfg: name, n, phase: label, questions: questions.length, ...counts, worst, examples }
        results.push(r)
        console.log(JSON.stringify(r))
      }
      if (state) await state.ctx.close()
    }
  }
}
writeFileSync(outFile, JSON.stringify(process.env.PERQ ? perq : results, null, 1))
await browser.close()
