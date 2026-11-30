"""
Builds the INITIAL question bank (provisional, 2026-11-30) from the Excel question bank:
a selection of real questions that fit the game as validated, to try the app with real
content. Not the definitive bank: no question is edited, rewritten or completed here — a
question that does not meet a criterion is left out, with its reason in the report.

    python scripts/build_initial_bank.py            (from the repository root)

Reads   docs/justsafe_question_bank.xlsx (never modified)
Writes  justsafe-trivia-app/src/content/questions/<category>.json   (the real bank)
        docs/initial_bank_report.md                                  (what and why)

Python standard library only (the .xlsx is read as the zip of XML files it is).

What it does with the existing columns (no new column):
- question, answer_a..d, correct, category, level, status: the question as it is; empty
  answers dropped (two, three or four answers); only whitespace is normalised (line breaks,
  non-breaking and repeated spaces), never a word.
- explanation: kept whole; its first suitable sentence is the key message ("Remember") —
  the second one when the first is only a verdict ("This is a myth."). "Why" in Read more
  is the rest of the explanation. No suitable sentence, or nothing distinct left for Why
  (or Why repeating Remember): the question is left out.
- reference: the source (Read more): its address, and as its name the title written after
  it in parentheses, or else the website's address (e.g. ipcc.ch).
- notes (the review's tags): any tag that questions the answer, the explanation, the
  reference, the wording or flags a possible duplicate leaves the question out.
"""

from __future__ import annotations

import json
import re
import sys
import zipfile
from collections import Counter, defaultdict
from pathlib import Path
from urllib.parse import urlparse
from xml.etree import ElementTree

ROOT = Path(__file__).resolve().parent.parent
EXCEL = ROOT / 'docs' / 'justsafe_question_bank.xlsx'
OUT_DIR = ROOT / 'justsafe-trivia-app' / 'src' / 'content' / 'questions'
REPORT = ROOT / 'docs' / 'initial_bank_report.md'
CATEGORIES = ROOT / 'justsafe-trivia-app' / 'src' / 'content' / 'categories.json'

# At most this many questions per category and level (4 × 2 × 47 = 376); fewer when fewer
# meet every criterion — the standard is never lowered to reach it.
PER_GROUP = 47
# Fact / Myth questions are many in some groups: this many go in before the four-answer
# questions, so a group keeps a variety of formats; more fill any room left (no cap).
FACT_MYTH_FIRST = 8

# Length limits (characters), from the analysis of the bank against the validated layout:
# the question; an answer with two or three answers (one under the other, the whole width);
# with four (the 2 × 2, narrowest in Trivia on a desktop).
MAX_QUESTION = 160
MAX_ANSWER = {2: 150, 3: 150, 4: 100}
# "Remember": a sentence that stands alone, between these lengths (up to 200 since
# 2026-11-30, always provided the result still fits a phone without scrolling).
MIN_REMEMBER = 35
MAX_REMEMBER = 200
# "Why" repeating Remember: a sentence of Why sharing this share of its meaningful words
# with Remember (Jaccard) says the same thing again.
REPEAT_OVERLAP = 0.6
STOPWORDS = set(
    'a an the of to in on and or for is are was were be been by with as at that this it its from which '
    'their they than can not no more most also has have had will would into about such these those there '
    'but if may'.split()
)

# The review's tags (notes) that leave a question out of the initial bank.
EXCLUDING_TAGS = {
    'check_answer': 'the marked answer may not be the only correct one (review)',
    'explanation_unsupported': 'the explanation is not supported by its source (review)',
    'ref_mismatch': 'the reference does not match the question (review)',
    'ref_unverified': 'the reference could not be verified (review)',
    'ref_not_official': 'the reference is not an official source (review)',
    'ref_url_unconfirmed': 'the reference address is not confirmed (review)',
    'wording_unclear': 'the wording is unclear (review)',
    'possible_duplicate': 'possible duplicate of another question (review)',
}

# Problems seen by hand in the analysis (2026-11-27), not detectable by a rule.
KNOWN_ISSUES = {
    'JS-0097': 'spelling mistake in the question ("offeset")',
    'JS-0099': 'spelling mistakes in an answer ("thraw", "atmophere")',
}

CONTEXT_START = re.compile(
    r'^(this|that|these|those|it|its|they|their|such|here|both|however|but|also|so|therefore|thus|'
    r'instead|yes|no|indeed|meanwhile|moreover|furthermore|then|there)\b',
    re.IGNORECASE,
)
VERDICT_ONLY = re.compile(
    r'^(this (statement |claim )?is (a )?(myth|fact|true|false|correct|incorrect)|(a )?myth|(a )?fact|'
    r'true|false|correct|incorrect)\.?$',
    re.IGNORECASE,
)
CITATION = re.compile(r'\((?:[^()]*,\s*)?(19|20)\d\d[a-z]?\)|et al\.|https?://|www\.|\bdoi\b', re.IGNORECASE)
SIGNED_URL = re.compile(r'X-Amz-|Signature=|Expires=|[?&]token=', re.IGNORECASE)
URL = re.compile(r'https?://[^\s]+')

# --- Reading the .xlsx ------------------------------------------------------------------

NS = {'m': 'http://schemas.openxmlformats.org/spreadsheetml/2006/main'}


def _text(node) -> str:
    # A cell's text: plain, or rich text in runs (phonetic hints ignored).
    return ''.join(t.text or '' for t in node.iter(f'{{{NS["m"]}}}t') if not _in_phonetic(node, t))


def _in_phonetic(root, target) -> bool:
    for rph in root.iter(f'{{{NS["m"]}}}rPh'):
        if any(t is target for t in rph.iter(f'{{{NS["m"]}}}t')):
            return True
    return False


def _column(ref: str) -> int:
    letters = re.match(r'[A-Z]+', ref).group(0)
    index = 0
    for letter in letters:
        index = index * 26 + ord(letter) - 64
    return index - 1


def read_rows(path: Path) -> list[dict[str, str]]:
    with zipfile.ZipFile(path) as book:
        shared = []
        if 'xl/sharedStrings.xml' in book.namelist():
            root = ElementTree.fromstring(book.read('xl/sharedStrings.xml'))
            shared = [_text(si) for si in root.findall('m:si', NS)]
        # Each cell's number format (a style index → its format): a percentage cell holds
        # 0.25 and shows 25%.
        formats = []
        if 'xl/styles.xml' in book.namelist():
            styles = ElementTree.fromstring(book.read('xl/styles.xml'))
            cell_xfs = styles.find('m:cellXfs', NS)
            formats = [int(xf.get('numFmtId', 0)) for xf in (cell_xfs if cell_xfs is not None else [])]
        sheet = sorted(n for n in book.namelist() if re.fullmatch(r'xl/worksheets/sheet\d+\.xml', n))[0]
        root = ElementTree.fromstring(book.read(sheet))
    table = []
    for row in root.iter(f'{{{NS["m"]}}}row'):
        values: dict[int, str] = {}
        for cell in row.findall('m:c', NS):
            kind = cell.get('t')
            if kind == 's':
                value = shared[int(cell.find('m:v', NS).text)]
            elif kind == 'inlineStr':
                value = _text(cell.find('m:is', NS))
            elif kind == 'b':
                # A TRUE / FALSE cell (the answers of a True / False question).
                value = 'True' if cell.find('m:v', NS).text == '1' else 'False'
            else:
                v = cell.find('m:v', NS)
                value = v.text if v is not None and v.text is not None else ''
                if kind in (None, 'n') and value:
                    # A number as Excel shows it: 100, not 100.0; a percentage as 25%.
                    style = int(cell.get('s', 0))
                    number_format = formats[style] if style < len(formats) else 0
                    number = float(value)
                    if number_format == 9:
                        value = f'{number * 100:.0f}%'
                    elif number_format == 10:
                        value = f'{number * 100:.2f}%'
                    else:
                        value = format(number, '.15g')
            values[_column(cell.get('r'))] = value
        if values:
            table.append([values.get(i, '') for i in range(max(values) + 1)])
    header = [h.strip() for h in table[0]]
    return [dict(zip(header, r + [''] * (len(header) - len(r)))) for r in table[1:] if any(c.strip() for c in r)]


# --- The screen: will the question fit? -------------------------------------------------
# Line wrapping with the game's own font (Noto Sans Variable: widths measured in the
# browser, 2026-11-27) and the heights measured around the question, calibrated on the
# running app (0–1 px). Reference windows: a desktop 1280 × 584 (Quiz and Trivia, Trivia
# the narrowest) and a phone 390 × 844.

_CHARS = [chr(i) for i in range(32, 127)] + [chr(c) for c in (0xB0, 0xA0, 0x2082, 0x2013, 0x2019, 0xB2, 0x2212, 0x201C, 0x201D, 0xE1, 0xFA, 0x2084, 0x2086, 0xB1, 0xE4)]
_PROMPT_24 = '6.24 6.86 12 15.67 13.78 22.15 18.55 6.67 8.35 8.35 12.96 13.87 7.1 7.66 6.84 10.25 13.87 13.87 13.87 13.87 13.87 13.87 13.87 13.87 13.87 13.87 6.84 6.98 13.87 13.87 13.87 11.76 21.53 16.99 16.06 15.48 17.59 13.32 13.06 17.54 18.36 9.91 8.18 16.2 13.68 22.9 19.75 19.06 15.02 19.06 15.96 13.51 14.02 18.14 16.08 24 16.66 15.43 14.26 7.87 10.25 7.87 13.2 10.85 9.34 14.64 15.29 12.65 15.29 14.57 9.58 15.29 15.82 7.46 7.44 15.31 7.42 23.66 15.82 15.12 15.29 15.29 10.97 12.22 10.7 15.82 14.14 21.14 14.45 14.14 11.98 9.89 12.77 9.89 13.87 10.15 6.24 7.2 12 5.57 9.31 13.99 11.28 11.28 14.64 15.82 7.2 7.2 13.87 14.64'
_ANSWER_18 = '4.68 4.99 8.14 11.63 10.3 15.75 13.37 4.5 5.83 5.83 9.83 10.3 5.02 5.76 4.97 7.18 10.3 10.3 10.3 10.3 10.3 10.3 10.3 10.3 10.3 10.3 4.97 5.02 10.3 10.3 10.3 8.3 16.16 12.1 11.86 11.48 13.18 10.04 9.68 13.07 13.61 6.66 5.56 11.65 9.83 16.72 14.27 14.17 11.07 14.17 11.57 9.9 10.24 13.45 11.36 17.15 11.48 10.85 10.37 5.94 7.18 5.94 10.3 7.61 5.99 10.53 11.27 9.04 11.27 10.53 6.68 11.27 11.48 5.09 5.09 10.58 5.09 17.28 11.48 11.11 11.27 11.27 7.81 8.87 7.31 11.48 9.85 14.94 10.08 9.86 8.71 7 9.92 7 10.3 7.67 4.68 5.4 9 3.62 6.62 10.39 7.43 7.43 10.53 11.48 5.4 5.4 10.3 10.53'


def _table(widths: str, scale: float = 1.0) -> dict[str, float]:
    return dict(zip(_CHARS, (float(w) * scale for w in widths.split())))


_BOLD_18 = '4.68 5.08 8.62 11.63 10.3 16.24 13.5 4.79 6.1 6.1 9.76 10.3 5.13 5.76 5.06 7.47 10.3 10.3 10.3 10.3 10.3 10.3 10.3 10.3 10.3 10.3 5.06 5.13 10.3 10.3 10.3 8.59 16.16 12.46 11.97 11.56 13.18 10.08 9.88 13.03 13.77 7 5.96 11.95 10.06 16.97 14.63 14.24 11.18 14.24 11.81 9.92 10.39 13.61 11.7 17.41 12.06 11.27 10.42 5.96 7.47 5.96 10.3 7.4 6.57 10.78 11.38 9.29 11.38 10.75 6.97 11.38 11.7 5.38 5.36 11.16 5.36 17.55 11.7 11.25 11.38 11.38 8.05 9.04 7.81 11.7 10.28 15.41 10.4 10.28 8.87 7.09 9.92 7.09 10.3 7.63 4.68 5.4 9 3.91 6.82 10.46 8.01 8.01 10.78 11.7 5.4 5.4 10.3 10.78'

FONTS = {
    'prompt24': _table(_PROMPT_24),
    'prompt20': _table(_PROMPT_24, 20 / 24),
    'prompt18': _table(_PROMPT_24, 18 / 24),
    'answer18': _table(_ANSWER_18),
    'remember18': _table(_BOLD_18),
}


def _width(text: str, font: str) -> float:
    table = FONTS[font]
    return sum(table.get(c, table['n']) for c in text)


def lines(text: str, width: float, font: str) -> int:
    count, current, space = 1, 0.0, _width(' ', font)
    for token in re.findall(r'\S+?(?:[-/](?=\S)|(?=\s)|$)|\s', text):
        if token == ' ':
            current += space
            continue
        w = _width(token, font)
        if current > 0 and current + w > width + 0.5:
            count, current = count + 1, 0.0
        if current == 0 and w > width:
            count += int(w // width)
            w %= width
        current += w
    return count


LAYOUTS = {
    # prompt width/font/line height; answer text width with 2–3 and with 4 answers; the
    # heights above, between and below; the window's height.
    'Quiz, desktop 1280 × 584': dict(pw=1197, pf='prompt24', plh=32, a23=1111, a4=506, top=146, k3=163, k24=171, bottom=12, phone=False, h=584),
    'Trivia, desktop 1280 × 584': dict(pw=797, pf='prompt24', plh=32, a23=711, a4=306, top=139, k3=163, k24=171, bottom=8, phone=False, h=584),
    'Quiz, phone 390 × 844': dict(pw=331, pf='prompt20', plh=28, a23=266, a4=266, top=183, k3=106, k24=106, bottom=8, phone=True, h=844),
    'Trivia, phone 390 × 844': dict(pw=331, pf='prompt20', plh=28, a23=266, a4=266, top=198, k3=107, k24=107, bottom=8, phone=True, h=844),
}
LINE = 24.75


def _tile(n_lines: int, answers: int, phone: bool) -> float:
    if phone:
        return max(52, n_lines * LINE + 16)
    return max(56, n_lines * LINE + 16) if answers == 3 else max(60, n_lines * LINE + 20)


def overflow(prompt: str, answers: list[str]) -> dict[str, int]:
    """Pixels of scroll the question needs in each reference window (0: it fits)."""
    result = {}
    n = len(answers)
    for name, c in LAYOUTS.items():
        prompt_lines = lines(prompt, c['pw'], c['pf'])
        if n == 4 and not c['phone']:
            a = [lines(t, c['a4'], 'answer18') for t in answers]
            block = max(_tile(a[0], 4, False), _tile(a[1], 4, False)) + max(_tile(a[2], 4, False), _tile(a[3], 4, False)) + 12
        else:
            gap = 10 if (c['phone'] or n == 3) else 12
            block = sum(_tile(lines(t, c['a23'], 'answer18'), n, c['phone']) for t in answers) + gap * (n - 1)
        k = c['k3'] if (n == 3 and not c['phone']) else c['k24']
        needed = c['top'] + prompt_lines * c['plh'] + k + block + c['bottom']
        result[name] = max(0, round(needed - c['h']))
    return result


def feedback_overflow(prompt: str, answers: list[str], correct: int, key: str) -> int:
    """
    Pixels of scroll the result needs on a phone 390 × 844 (measured on the running app,
    2026-11-30): the question, the verdict, the player's answer and the correct one, and
    Remember — at the worst, a wrong answer chosen (the longest wrong one). The Quiz's
    result is the tallest (Trivia's has 29 px more room). On a desktop it fits in two
    columns (checked in the browser).
    """
    def tile(text: str) -> float:
        # The result's tiles: 264 px of text (a 3 px border, 1 px wider than the question's).
        return max(54, lines(text, 264, 'answer18') * LINE + 18)

    wrong = max((tile(a) for i, a in enumerate(answers) if i != correct), default=0)
    needed = (
        177 + lines(prompt, 331, 'prompt18') * 28 + 137
        + wrong + 10 + tile(answers[correct]) + 15
        + 76 + lines(key, 315, 'remember18') * LINE + 79
    )
    return max(0, round(needed - 844))


# --- Text --------------------------------------------------------------------------------


def clean(text: str) -> str:
    """Whitespace only: line breaks, non-breaking and repeated spaces. Never a word."""
    return re.sub(r'\s+', ' ', text.replace(' ', ' ')).strip()


def sentences(text: str) -> list[str]:
    protected = re.sub(
        r'\b(e\.g|i\.e|etc|vs|approx|Dr|Mr|Ms|No|Fig|al|U\.S|U\.K|St)\.',
        lambda m: m.group(0).replace('.', '\u0000'),
        text,
    )
    parts = re.split(r'(?<=[.!?])\s+(?=[A-Z“"‘\'(0-9])', protected)
    return [p.replace('\u0000', '.').strip() for p in parts if p.strip()]


def remember(explanation: str) -> tuple[str | None, str]:
    """The key message: the first sentence that stands alone; why not, otherwise."""
    parts = sentences(explanation)
    if not parts:
        return None, 'empty explanation'
    first = parts[0]
    if VERDICT_ONLY.match(first):
        if len(parts) < 2:
            return None, 'the explanation is only a verdict'
        first = parts[1]
    if CITATION.search(first):
        return None, 'its first sentence holds a citation or an address'
    if CONTEXT_START.match(first):
        return None, 'its first sentence does not stand alone (starts with "%s")' % first.split()[0]
    if len(first) < MIN_REMEMBER:
        return None, 'its first sentence is too short to stand alone (%d characters)' % len(first)
    if len(first) > MAX_REMEMBER:
        return None, 'its first sentence is too long for Remember (%d characters, at most %d)' % (len(first), MAX_REMEMBER)
    if not first.endswith(('.', '!', '?')):
        return None, 'its first sentence is not a complete sentence'
    return first, ''


def why(explanation: str, key: str) -> str:
    """Why in Read more: the explanation without Remember's sentence (as the app:
    src/services/feedbackText.ts)."""
    at = explanation.find(key)
    if at < 0:
        return explanation
    return re.sub(r'\s+', ' ', explanation[:at] + ' ' + explanation[at + len(key):]).strip()


def _meaning(text: str) -> set[str]:
    return {w for w in re.sub(r'[^a-z0-9 ]', ' ', text.lower()).split() if w not in STOPWORDS and len(w) > 2}


def why_problem(explanation: str, key: str) -> str:
    """Why Remember and Why would not complement each other ('' when they do)."""
    rest = why(explanation, key)
    if not [s for s in sentences(rest) if not VERDICT_ONLY.match(s)]:
        return 'the explanation is only its Remember sentence'
    words = _meaning(key)
    for s in sentences(rest):
        other = _meaning(s)
        if other and len(words & other) / len(words | other) >= REPEAT_OVERLAP:
            return 'Why repeats Remember'
    return ''


def source(reference: str) -> tuple[dict | None, str]:
    text = clean(reference)
    found = URL.search(text)
    if not found:
        return None, 'the reference has no address'
    url = found.group(0).rstrip('.,;)')
    if SIGNED_URL.search(url):
        return None, 'the reference is a temporary signed link'
    host = urlparse(url).netloc.lower().removeprefix('www.')
    if not host:
        return None, 'the reference address is not valid'
    rest = (text[: found.start()] + text[found.end():]).strip()
    title = re.sub(r'^\((.*)\)$', r'\1', rest).strip().rstrip('.').strip()
    return {'label': title or host, 'url': url}, ''


def tokens(text: str) -> set[str]:
    return set(re.sub(r'[^a-z0-9 ]', '', text.lower()).split())


def is_fact_myth(answers: list[str]) -> bool:
    return sorted(a.lower() for a in answers) == ['fact', 'myth']


def is_true_false(answers: list[str]) -> bool:
    return sorted(a.lower() for a in answers) in (['false', 'true'], ['no', 'yes'])


# --- Selection ---------------------------------------------------------------------------


def check(row: dict[str, str], categories: dict[str, str]) -> tuple[dict | None, list[str]]:
    """The question as the app reads it, or why it stays out of the initial bank."""
    reasons = []
    qid = row['id'].strip()
    raw_answers = [row[f'answer_{x}'] for x in 'abcd']
    answers = [clean(a) for a in raw_answers if a.strip()]
    letters = [x for x, a in zip('abcd', raw_answers) if a.strip()]
    prompt = clean(row['question'])
    correct = row['correct'].strip().lower()

    tags = [t.strip() for t in row.get('notes', '').split(';') if t.strip()]
    reasons += [EXCLUDING_TAGS[t] for t in tags if t in EXCLUDING_TAGS]
    if qid in KNOWN_ISSUES:
        reasons.append(KNOWN_ISSUES[qid])

    # Structure: the app's model.
    if row['category'].strip() not in categories:
        reasons.append('unknown category')
    if row['level'].strip().lower() not in ('basic', 'challenge'):
        reasons.append('unknown level')
    if letters != list('abcd')[: len(letters)] or not 2 <= len(answers) <= 4:
        reasons.append('answers are not two, three or four in order')
    if correct not in letters:
        reasons.append('the correct answer is not one of the answers')
    if len({a.lower() for a in answers}) != len(answers):
        reasons.append('two answers are the same')

    # The text as written: signs of something missing or inconsistent (never corrected).
    if '  ' in row['question'] or any('  ' in a for a in raw_answers):
        reasons.append('a double space in the text: a word may be missing')
    if '__' in prompt:
        reasons.append('the question has a blank to fill in')
    if not prompt.endswith(('?', ':', '.')):
        reasons.append('the question does not end as a sentence or a question')
    if len({a.endswith('.') for a in answers}) > 1:
        reasons.append('some answers end with a full stop and others do not')

    # The screen.
    if len(prompt) > MAX_QUESTION:
        reasons.append('the question is too long (%d characters, at most %d)' % (len(prompt), MAX_QUESTION))
    longest = max((len(a) for a in answers), default=0)
    if answers and longest > MAX_ANSWER.get(len(answers), 0):
        reasons.append('an answer is too long (%d characters, at most %d with %d answers)' % (longest, MAX_ANSWER[len(answers)], len(answers)))
    scroll = overflow(prompt, answers) if answers else {}
    over = {k: v for k, v in scroll.items() if v > 0}
    if over:
        reasons.append('does not fit without scrolling: ' + ', '.join(f'{k} +{v} px' for k, v in over.items()))

    # Remember and the source.
    explanation = clean(row['explanation'])
    key, why_not = remember(explanation)
    if key is None:
        reasons.append('no Remember: ' + why_not)
    elif why_problem(explanation, key):
        reasons.append('no distinct Why: ' + why_problem(explanation, key))
    elif correct in letters:
        extra = feedback_overflow(prompt, answers, letters.index(correct), key)
        if extra:
            reasons.append(f'the result does not fit without scrolling: phone 390 × 844 +{extra} px')
    src, why_not = source(row['reference'])
    if src is None:
        reasons.append(why_not)

    if reasons:
        return None, reasons
    return {
        'id': qid,
        'categoryId': categories[row['category'].strip()],
        'difficulty': row['level'].strip().lower(),
        'prompt': prompt,
        'options': [{'id': x, 'text': a} for x, a in zip(letters, answers)],
        'correctOptionId': correct,
        'feedback': {'explanation': explanation, 'takeaway': key},
        'source': src,
        'validationStatus': 'draft',
    }, []


def spread(items: list[dict], count: int) -> list[dict]:
    """`count` items spread evenly over the list (kept in its order)."""
    if count >= len(items):
        return list(items)
    if count <= 0:
        return []
    step = len(items) / count
    return [items[int(i * step + step / 2)] for i in range(count)]


def text_length(q: dict) -> int:
    return len(q['prompt']) + sum(len(o['text']) for o in q['options'])


def choose(eligible: list[dict]) -> list[dict]:
    """At most PER_GROUP questions, every format kept, varied lengths. Two-answer True/False
    or Yes/No, other two-answer and three-answer questions first (the rarer formats); then
    up to FACT_MYTH_FIRST Fact/Myth questions, then four-answer ones; any room left is
    filled with the other Fact/Myth questions (no cap on Fact/Myth since 2026-11-30). Each
    format spread over its lengths."""
    answers = lambda q: [o['text'] for o in q['options']]
    fact_myth = sorted((q for q in eligible if is_fact_myth(answers(q))), key=text_length)
    binary = [q for q in eligible if is_true_false(answers(q))]
    other_two = [q for q in eligible if len(q['options']) == 2 and q not in fact_myth and q not in binary]
    three = [q for q in eligible if len(q['options']) == 3]
    four = sorted((q for q in eligible if len(q['options']) == 4), key=text_length)
    chosen = binary + other_two + three
    first = spread(fact_myth, min(FACT_MYTH_FIRST, PER_GROUP - len(chosen)))
    chosen += first
    chosen += spread(four, PER_GROUP - len(chosen))
    chosen += spread([q for q in fact_myth if q not in first], PER_GROUP - len(chosen))
    return sorted(chosen[:PER_GROUP], key=lambda q: q['id'])


def main() -> int:
    categories = {c['name']: c['id'] for c in json.loads(CATEGORIES.read_text(encoding='utf-8'))}
    rows = read_rows(EXCEL)
    excluded: dict[str, list[str]] = {}
    eligible: dict[tuple[str, str], list[dict]] = defaultdict(list)
    for row in rows:
        question, reasons = check(row, categories)
        if question is None:
            excluded[row['id'].strip()] = reasons
        else:
            eligible[(question['categoryId'], question['difficulty'])].append(question)

    # A question too close to another one already in (near-identical wording) stays out.
    seen: list[tuple[str, set[str]]] = []
    for key in sorted(eligible):
        kept = []
        for q in eligible[key]:
            words = tokens(q['prompt'])
            twin = next((i for i, w in seen if len(words & w) / max(1, len(words | w)) >= 0.82), None)
            if twin:
                excluded[q['id']] = [f'near-identical to {twin}']
            else:
                seen.append((q['id'], words))
                kept.append(q)
        eligible[key] = kept

    selected = {key: choose(qs) for key, qs in eligible.items()}
    not_chosen = {key: [q['id'] for q in qs if q not in selected[key]] for key, qs in eligible.items()}

    OUT_DIR.mkdir(parents=True, exist_ok=True)
    for old in OUT_DIR.glob('*.json'):
        old.unlink()
    for category in categories.values():
        bank = [q for (c, _), qs in sorted(selected.items()) if c == category for q in qs]
        bank.sort(key=lambda q: (q['difficulty'], q['id']))
        (OUT_DIR / f'{category}.json').write_text(json.dumps(bank, ensure_ascii=False, indent=2) + '\n', encoding='utf-8')

    write_report(rows, categories, selected, eligible, excluded, not_chosen)
    total = sum(len(v) for v in selected.values())
    print(f'{len(rows)} questions read, {total} selected, {len(excluded)} excluded. Report: {REPORT.relative_to(ROOT)}')
    return 0


def write_report(rows, categories, selected, eligible, excluded, not_chosen):
    order = [(c, d) for c in categories.values() for d in ('basic', 'challenge')]
    names = {v: k for k, v in categories.items()}
    all_selected = [q for qs in selected.values() for q in qs]
    lines_ = [
        '# Initial question bank — selection report',
        '',
        'Generated by `scripts/build_initial_bank.py` from `docs/justsafe_question_bank.xlsx`.',
        'Provisional bank to try the app with real content; not the definitive bank. No question',
        'was edited: a question that does not meet a criterion is left out, with its reason.',
        '',
        f'- Questions in the Excel: **{len(rows)}**',
        f'- Selected: **{len(all_selected)}** (at most {PER_GROUP} per category and level)',
        f'- Meeting every criterion: **{sum(len(v) for v in eligible.values())}**',
        f'- Excluded: **{len(excluded)}**',
        '',
        '## Selected, by category and level',
        '',
        '| Category | Level | Selected | Meeting every criterion | 2 answers | 3 answers | 4 answers |',
        '|---|---|---|---|---|---|---|',
    ]
    for c, d in order:
        qs = selected.get((c, d), [])
        n = Counter(len(q['options']) for q in qs)
        lines_.append(f'| {names[c]} | {d.title()} | {len(qs)} | {len(eligible.get((c, d), []))} | {n[2]} | {n[3]} | {n[4]} |')
    n = Counter(len(q['options']) for q in all_selected)
    lines_ += [
        f'| **All** | | **{len(all_selected)}** | | {n[2]} | {n[3]} | {n[4]} |',
        '',
        f'Fact / Myth questions selected: {sum(is_fact_myth([o["text"] for o in q["options"]]) for q in all_selected)} '
        f'(no cap: {FACT_MYTH_FIRST} per group before the four-answer questions, more to fill any room left). True / False: {sum(is_true_false([o["text"] for o in q["options"]]) for q in all_selected)}.',
        '',
        '## Criteria',
        '',
        f'- Question at most {MAX_QUESTION} characters; an answer at most {MAX_ANSWER[2]} (two or three answers) or {MAX_ANSWER[4]} (four).',
        '- Fits without scrolling in the reference windows: Quiz and Trivia on a desktop 1280 × 584, and a phone 390 × 844.',
        f'- Remember: the first sentence of the explanation (the second after a bare verdict), standing alone, {MIN_REMEMBER}–{MAX_REMEMBER} characters, no citation.',
        "- Why (Read more): the rest of the explanation, without Remember's sentence."
        ' Left out when nothing distinct remains (an explanation of one sentence) or when a sentence of it repeats Remember.',
        '- The whole explanation and the source are kept as in the Excel.',
        '- Source: an address that is not a temporary link; its name from the title in parentheses, or the website.',
        '- None of the review tags: ' + ', '.join(f'`{t}`' for t in EXCLUDING_TAGS) + '.',
        '- No sign of a missing word, a blank, an unfinished question or mixed answer punctuation; no near-identical question.',
        '',
        '## Excluded questions',
        '',
        '| Id | Category | Level | Reasons |',
        '|---|---|---|---|',
    ]
    by_id = {r['id'].strip(): r for r in rows}
    reason_counts = Counter()
    for qid in sorted(excluded):
        r = by_id[qid]
        reason_counts.update(re.sub(r'\s*\(.*|:.*', '', x) for x in excluded[qid])
        lines_.append(f'| {qid} | {r["category"]} | {r["level"]} | {"; ".join(excluded[qid])} |')
    lines_ += ['', '### Reasons (a question may have several)', '', '| Reason | Questions |', '|---|---|']
    lines_ += [f'| {reason} | {count} |' for reason, count in reason_counts.most_common()]
    lines_ += ['', '## Meeting every criterion but not selected (balance and variety)', '']
    for c, d in order:
        ids = not_chosen.get((c, d), [])
        if ids:
            lines_.append(f'- {names[c]} — {d.title()} ({len(ids)}): {", ".join(ids)}')
    REPORT.write_text('\n'.join(lines_) + '\n', encoding='utf-8')


if __name__ == '__main__':
    sys.exit(main())
