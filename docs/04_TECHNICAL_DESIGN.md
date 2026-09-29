# JUSTSAFE Serious Game

# Technical Design Document (TDD)

## Responsive Progressive Web Application (PWA)

Technical Architecture Specification for MVP Implementation


---

# Document Control

- **Document Version:** 2.1.0
- **Status:** Approved Technical Architecture Specification
- **Target Release:** Progressive Web Application (PWA) MVP
- **Reference Specification:** docs/03_SDD.md


## Architectural Guidance Note

All TypeScript interfaces, state data structures, folder structures and code examples provided in this document represent architectural guidance.

They describe the intended structural contracts of the application and may evolve naturally during implementation.

Implementation decisions should prioritise maintainability, simplicity and MVP validation over premature technical complexity.


---

# 1. Frontend Technology Stack & Tooling Decisions

To satisfy the requirements of playability, usability, cross-device responsiveness, accessibility and future extensibility, the MVP will use the following technology stack:


| Layer | Technology Choice | Purpose |
|---|---|---|
| Framework | React 18+ with TypeScript | Component-based UI and type safety |
| Build Tooling | Vite | Fast development and production bundling |
| UI Components | shadcn/ui with Radix primitives | Accessible reusable components |
| Styling | Tailwind CSS + CSS Variables | Responsive design and visual tokens |
| PWA | vite-plugin-pwa | Manifest and service worker support |
| Testing | Vitest + Testing Library | Logic, component and accessibility testing |
| E2E Testing | Playwright | Complete gameplay validation |


---

# 1.1 React with TypeScript

## Choice

React 18+ with TypeScript.


## Rationale

TypeScript provides:

- strong typing for questions, categories and difficulty levels;
- safer state management;
- maintainable component development;
- clearer future backend integration.


React provides:

- reusable components;
- declarative UI development;
- mature ecosystem;
- suitability for responsive web applications.


The MVP remains fully independent from backend infrastructure.


---

# 1.2 UI Component Approach: shadcn/ui

## Choice

shadcn/ui using Radix UI primitives.


## Rationale

shadcn/ui provides:

- accessible components;
- WAI-ARIA compatible behaviour;
- keyboard navigation support;
- focus management;
- reusable UI foundations.


Components remain owned by the project and can be customised.

The implementation should maintain:

- WCAG 2.2 alignment;
- minimum 44x44px touch targets;
- high contrast support;
- clear focus indicators.


---

# 1.3 Styling Approach: Tailwind CSS

## Choice

Tailwind CSS with CSS Variables for design tokens.


## Purpose

Tailwind provides:

- responsive layouts;
- consistent spacing;
- rapid UI iteration;
- maintainable styling.


CSS variables will manage:

- colours;
- contrast modes;
- typography;
- theme adaptation.


---

# 2. Visual Design & Gamification Principles

JUSTSAFE Trivia Game must be designed as a serious game, not as a traditional educational questionnaire.

The experience should combine climate learning with engaging game mechanics.


## 2.1 Visual Identity Principles

The design should balance:


## Kahoot-like engagement

Inspired by:

- clear question cards;
- immediate feedback;
- strong visual hierarchy;
- simple interaction patterns.


## Duolingo-like progression

Inspired by:

- visible progress;
- category development;
- milestones;
- achievement feeling.


## Resilience Kit Visualisation

The Resilience Kit should provide:

- collectible visual elements;
- progress indicators;
- achievement feedback;
- sense of personal development.


## Accessibility-first Game Design

The visual system must support:

- elderly users;
- users with disabilities;
- different digital literacy levels.


Principles:

- large interactive elements;
- readable typography;
- generous spacing;
- simple layouts;
- optimistic and empowering visual language;
- reduced cognitive load.


Animations must respect:

```css
prefers-reduced-motion