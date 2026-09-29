\# CLAUDE.md — JUSTSAFE Trivia Game



\## Project role



You are assisting with the implementation of the JUSTSAFE Trivia Game MVP.



This is a serious climate resilience learning game developed as a Progressive Web Application (PWA).



The project documentation is the source of truth.



Before making important decisions, always consult:



\- docs/

\- 00\_SOURCE\_OF\_TRUTH/

\- 01\_PROJECT\_DECISIONS/



\---



\## Development philosophy



Build slowly and correctly.



Follow these principles:



\- Implement small validated steps.

\- Do not generate large amounts of code without validation.

\- Explain important changes before modifying files.

\- Prefer simple maintainable solutions.

\- Avoid unnecessary complexity.



\---



\## MVP scope



The first objective is a vertical slice:



Question

↓

Answer

↓

Feedback

↓

Resilience Progress

↓

Unlock

↓

Result



Start with:



\- one category;

\- small validated question dataset;

\- one complete gameplay loop;

\- one Resilience Kit progression example.



\---



\## Architecture principles



Maintain this separation:



Content

↓

Game Engine

↓

Interface



Rules:



\- Questions must be separated from application logic.

\- Game rules must not depend on UI components.

\- UI components must not contain business logic.

\- Keep future backend integration possible.



\---



\## Technology stack



Use:



\- React

\- TypeScript

\- Vite

\- Tailwind CSS

\- shadcn/ui

\- PWA approach



\---



\## Explicit exclusions for MVP



Do not introduce unless requested:



\- backend;

\- database;

\- authentication;

\- user accounts;

\- CMS;

\- multiplayer;

\- rankings;

\- analytics dashboards.



\---



\## Workflow



Before implementation:



1\. Analyse the task.

2\. Explain the objective.

3\. Identify risks.

4\. Propose minimal changes.



During implementation:



\- Modify the minimum required files.

\- Keep the project structure clean.

\- Run validation after changes.



After implementation:



Report:



\- files changed;

\- tests executed;

\- remaining risks.



\---



\## Code quality



Prioritise:



\- readability;

\- maintainability;

\- accessibility;

\- TypeScript safety;

\- reusable components.



Do not redesign architecture without strong justification.

