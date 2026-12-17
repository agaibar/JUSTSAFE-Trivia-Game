"""
Builds the app's question bank from the PROVISIONAL updated Excel bank (2026-12-17): every
question that can be played as it is. Not the definitive bank approved by the partners.

    python scripts/build_question_bank.py            (from the repository root)

Reads   docs/justsafe_question_bank_actualizado.xlsx, sheet "refined_corto" (never modified)
Writes  justsafe-trivia-app/src/content/questions/<category>.json   (the bank the app and
                                                                     Django both play)
        docs/question_bank_report.md                                 (what and why)

Python standard library only; the .xlsx reader is the one of build_initial_bank.py (the
previous, initial bank: still in Git, recoverable with its own script and Excel).

No text is rewritten, shortened or completed here. Only whitespace is normalised (line
breaks, non-breaking and repeated spaces). The columns, as the app reads them:
- question, answer_a..d, correct, category, level: the question; empty answers at the end
  dropped (two, three or four answers), the option ids are the column letters.
- explanation_short: "Remember", always shown after an answer (feedback.takeaway).
- explanation_long (optional): its continuation in Read more ("Why", below Remember). The
  full explanation is both, in order (feedback.explanation), so Why is the long part and
  nothing is said twice. A sentence of the long part that repeats one of the short part is
  left out of it (said once, in Remember), and reported.
- reference: the source in Read more — an address as a link (its name: the text written with
  it, else the website), a citation without an address as plain text.
- notes, review_note, cambios_hechos: editorial review, never played; reported.

A question is left out only when it cannot be played correctly (structure): its reason is in
the report. Editorial doubts (notes, review notes, possible duplicates) do not leave it out:
they are listed for review.
"""

from __future__ import annotations

import json
import re
import sys
from collections import Counter, defaultdict
from pathlib import Path
from urllib.parse import urlparse

from build_initial_bank import read_rows

ROOT = Path(__file__).resolve().parent.parent
EXCEL = ROOT / 'docs' / 'justsafe_question_bank_actualizado.xlsx'
SHEET = 'refined_corto'
OUT_DIR = ROOT / 'justsafe-trivia-app' / 'src' / 'content' / 'questions'
REPORT = ROOT / 'docs' / 'question_bank_report.md'
CATEGORIES = ROOT / 'justsafe-trivia-app' / 'src' / 'content' / 'categories.json'

LETTERS = 'abcd'
LEVELS = {'basic': 'basic', 'challenge': 'challenge'}
URL = re.compile(r'https?://[^\s]+')
# A temporary signed link (it stops working): played without its address.
SIGNED_URL = re.compile(r'X-Amz-|Signature=|Expires=|[?&]token=', re.IGNORECASE)
# Two questions this alike (shared words) are listed as possible duplicates.
NEAR_DUPLICATE = 0.7
STOPWORDS = set(
    'the a an of to in is and or what which for on by are how does do can it with that this be as its'.split()
)


def clean(text: str) -> str:
    """Whitespace only: line breaks, non-breaking and repeated spaces. Never a word."""
    return re.sub(r'\s+', ' ', (text or '').replace(' ', ' ')).strip()


def sentences(text: str) -> list[str]:
    protected = re.sub(
        r'\b(e\.g|i\.e|etc|vs|approx|Dr|Mr|Ms|No|Fig|al|U\.S|U\.K|St)\.',
        lambda m: m.group(0).replace('.', '\u0000'),
        text,
    )
    parts = re.split(r'(?<=[.!?])\s+(?=[A-Z“"‘\'(0-9])', protected)
    return [p.replace('\u0000', '.').strip() for p in parts if p.strip()]


def words(text: str) -> set[str]:
    return set(re.findall(r'[a-z0-9]+', text.lower())) - STOPWORDS


def continuation(short: str, long: str) -> tuple[str, list[str]]:
    """The long explanation without what the short one already says (each sentence once)."""
    said = {s.lower() for s in sentences(short)}
    kept, dropped = [], []
    for s in sentences(long):
        (dropped if s.lower() in said or s.lower() == short.lower() else kept).append(s)
    return ' '.join(kept), dropped


def source(reference: str) -> tuple[dict | None, str]:
    """The reference as the app shows it, and a note when it is not a plain address."""
    text = clean(reference)
    if not text:
        return None, 'no reference'
    found = URL.search(text)
    if not found:
        return {'label': text}, 'citation without an address (shown as text)'
    url = found.group(0)
    # A text fragment (#:~:text=...) may end with its sentence's full stop; elsewhere a
    # trailing stop, comma or bracket belongs to the sentence around the address.
    if '#:~:text=' not in url:
        url = url.rstrip('.,;)')
    host = urlparse(url).netloc.lower().removeprefix('www.')
    rest = (text[: found.start()] + text[found.end():]).strip()
    label = re.sub(r'^\((.*)\)$', r'\1', rest).strip()
    if not host:
        return {'label': text}, 'address not valid (shown as text)'
    if SIGNED_URL.search(url):
        return {'label': label or text}, 'temporary signed link (shown as text)'
    return {'label': label or host, 'url': url}, ('address with a citation' if label else '')


def check(row: dict[str, str], categories: dict[str, str]) -> tuple[dict | None, list[str], dict]:
    """The question as the app plays it, or None and why it cannot be played."""
    qid = clean(row.get('id', ''))
    problems = []
    if not re.fullmatch(r'JS-\d{4}', qid):
        problems.append(f'id not valid ({qid!r})')
    category = categories.get(clean(row.get('category', '')).lower())
    if not category:
        problems.append(f'unknown category ({row.get("category")!r})')
    level = LEVELS.get(clean(row.get('level', '')).lower())
    if not level:
        problems.append(f'unknown level ({row.get("level")!r})')
    prompt = clean(row.get('question', ''))
    if not prompt:
        problems.append('no question')
    answers = [clean(row.get(f'answer_{k}', '')) for k in LETTERS]
    while answers and not answers[-1]:
        answers.pop()
    if '' in answers:
        problems.append('an empty answer between others')
    if not 2 <= len(answers) <= 4:
        problems.append(f'{len(answers)} answers (two to four needed)')
    if len({a.lower() for a in answers}) != len(answers):
        problems.append('two answers are the same')
    correct = clean(row.get('correct', '')).lower()
    if len(correct) != 1 or correct not in LETTERS[: len(answers)] or not answers[LETTERS.index(correct)]:
        problems.append(f'the correct answer ({row.get("correct")!r}) is not one of its answers')
    short = clean(row.get('explanation_short', ''))
    if not short:
        problems.append('no short explanation')
    long, repeated = continuation(short, clean(row.get('explanation_long', '')))
    src, src_note = source(row.get('reference', ''))
    info = {'repeated': repeated, 'source_note': src_note}
    if problems:
        return None, problems, info
    question = {
        'id': qid,
        'categoryId': category,
        'difficulty': level,
        'prompt': prompt,
        'options': [{'id': LETTERS[i], 'text': a} for i, a in enumerate(answers)],
        'correctOptionId': correct,
        'feedback': {'explanation': f'{short} {long}'.strip(), 'takeaway': short},
        **({'source': src} if src else {}),
        'validationStatus': 'draft',
    }
    return question, [], info


def main() -> int:
    categories = {c['name'].lower(): c['id'] for c in json.loads(CATEGORIES.read_text(encoding='utf-8'))}
    rows = read_rows(EXCEL)
    previous = {
        q['id']: q for f in OUT_DIR.glob('*.json') for q in json.loads(f.read_text(encoding='utf-8'))
    }
    played, excluded, infos = [], [], {}
    for row in rows:
        question, problems, info = check(row, categories)
        infos[clean(row.get('id', ''))] = info
        if question:
            played.append(question)
        else:
            excluded.append((clean(row.get('id', '')), problems))
    ids = Counter(q['id'] for q in played)
    for qid in [i for i, n in ids.items() if n > 1]:
        excluded += [(qid, ['the same id twice'])]
        played = [q for q in played if q['id'] != qid]

    by_category = defaultdict(list)
    for q in played:
        by_category[q['categoryId']].append(q)
    for path in OUT_DIR.glob('*.json'):
        path.unlink()
    for category_id, questions in sorted(by_category.items()):
        questions.sort(key=lambda q: q['id'])
        (OUT_DIR / f'{category_id}.json').write_text(json.dumps(questions, ensure_ascii=False, indent=2) + '\n', encoding='utf-8')

    write_report(rows, played, excluded, infos, previous)
    print(f'{len(rows)} rows read, {len(played)} questions written, {len(excluded)} left out. Report: {REPORT.relative_to(ROOT)}')
    return 0


def write_report(rows, played, excluded, infos, previous) -> None:
    by_id = {clean(r.get('id', '')): r for r in rows}
    out = [
        '# Question bank — provisional updated bank (report)',
        '',
        f'Generated by `scripts/build_question_bank.py` from `docs/{EXCEL.name}` (sheet `{SHEET}`).',
        'Not the definitive bank approved by the partners. Nothing in the Excel is changed; only',
        'whitespace is normalised.',
        '',
        '## Totals',
        '',
        f'- Rows read: {len(rows)}',
        f'- Questions in the app: {len(played)}',
        f'- Left out (cannot be played as they are): {len(excluded)}',
        '',
        '| Category | Basic | Challenge | Total |',
        '|---|---|---|---|',
    ]
    for cat in sorted({q['categoryId'] for q in played}):
        b = sum(1 for q in played if q['categoryId'] == cat and q['difficulty'] == 'basic')
        c = sum(1 for q in played if q['categoryId'] == cat and q['difficulty'] == 'challenge')
        out.append(f'| {cat} | {b} | {c} | {b + c} |')
    b = sum(1 for q in played if q['difficulty'] == 'basic')
    out += [f'| **All** | {b} | {len(played) - b} | {len(played)} |', '']
    answers = Counter(len(q['options']) for q in played)
    out += ['Answers per question: ' + ', '.join(f'{n} answers: {answers[n]}' for n in sorted(answers)), '']
    with_long = sum(1 for q in played if q['feedback']['explanation'] != q['feedback']['takeaway'])
    out += [f'With a long explanation (Read more): {with_long}; short only: {len(played) - with_long}.', '']

    out += ['## Left out', '']
    out += [f'- {qid}: {"; ".join(p)}' for qid, p in excluded] or ['None.']
    out += ['']

    repeated = {qid: i['repeated'] for qid, i in infos.items() if i['repeated']}
    out += ['## Long explanation repeating the short one', '']
    out += (
        [f'- {qid}: left out of Read more (already in Remember): "{" / ".join(r)}"' for qid, r in repeated.items()]
        or ['None: no sentence of a long explanation repeats its short one.']
    )
    out += ['']

    notes = Counter(i['source_note'] for i in infos.values() if i['source_note'])
    out += ['## References', '']
    out += [f'- {note}: {n}' for note, n in notes.most_common()] or ['Every reference is a plain address.']
    out += ['']

    out += ['## Pending editorial review (played, listed for the partners)', '', '| id | notes | review note |', '|---|---|---|']
    for qid, r in sorted(by_id.items()):
        if clean(r.get('notes', '')) or clean(r.get('review_note', '')):
            out.append(f'| {qid} | {clean(r.get("notes", ""))} | {clean(r.get("review_note", "")).replace("|", "/")} |')
    out += ['']

    out += ['## Possible duplicates (played, listed for review)', '']
    pairs = []
    for i, a in enumerate(played):
        for b in played[i + 1:]:
            wa, wb = words(a['prompt']), words(b['prompt'])
            if wa and wb and len(wa & wb) / len(wa | wb) >= NEAR_DUPLICATE:
                pairs.append(f'- {a["id"]} / {b["id"]} ({a["difficulty"]} / {b["difficulty"]}): "{a["prompt"]}" / "{b["prompt"]}"')
    out += pairs or ['None.']
    out += ['']

    now = {q['id']: q for q in played}
    gone = sorted(set(previous) - set(now))
    changed = sorted(i for i in set(previous) & set(now) if previous[i]['prompt'] != now[i]['prompt'])
    out += [
        '## Compared with the bank the app played before',
        '',
        f'- Questions before: {len(previous)}; now: {len(now)}; same id kept: {len(set(previous) & set(now))}.',
        f'- No longer in the bank: {", ".join(gone) or "none"}.',
        f'- Same id, question reworded: {", ".join(changed) or "none"}.',
        '',
        'Saved games keep their own copy of the questions they played (local history) or only',
        'totals per category (accounts): neither changes.',
        '',
    ]
    REPORT.write_text('\n'.join(out), encoding='utf-8')


if __name__ == '__main__':
    sys.exit(main())
