# DEVELOPMENT / MOCK CONTENT — not JUSTSAFE questions

Artificial questions for developing and testing the game modes while the validated
question bank is being prepared. They are NOT reviewed by the JUSTSAFE partners and
must never reach a pilot or production build.

- `questions/`: 4 categories × 2 difficulties × 5 questions = 40 questions.
- Same Question model as the real content, marked `"validationStatus": "mock"`.
- No Kit content: the Quiz Resilience Kit (one piece per category) is derived from the
  answers.
- Correct answers spread across A, B, C and D.
- Loaded only by the development server (see `src/services/contentService.ts`); a
  production build uses `src/content/` only.

The final bank (CSV / Excel from the partners) will take over without changes to the
game logic.
