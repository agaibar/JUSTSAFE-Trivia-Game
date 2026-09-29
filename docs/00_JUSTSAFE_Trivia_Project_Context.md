# JUSTSAFE Trivia Game – Project Context

## 1. Project Overview

JUSTSAFE Trivia Game is a serious educational game developed within the JUSTSAFE project, WP5 Task 5.1.

The objective is to create an accessible and engaging game-based learning tool to improve climate literacy, awareness and resilience knowledge among different target groups, including elderly people, students and general audiences.

The game will support the experimental activities of Demo 4, particularly:
- Žilina (Slovakia): rural/peri-urban communities, including elderly people and vulnerable groups.
- Chios (Greece): school communities and students focused on climate risks and adaptation.

The first version will be developed as a Progressive Web Application (PWA), accessible through a web browser on smartphones, tablets and computers.

---

# 2. Development Philosophy

The project will be developed progressively following professional software development practices.

Main principles:

- Build a stable MVP first.
- Avoid unnecessary complexity in early stages.
- Keep the architecture modular and easy to extend.
- Separate content, game logic and user interface.
- Make future migration to backend services possible without redesigning the application.
- Prioritise accessibility and usability from the beginning.

The initial objective is not to build a complete platform, but a functional, maintainable and demonstrable serious game.

---

# 3. Initial MVP Scope

The first MVP should provide:

- Web-based access without mandatory registration.
- Responsive design for mobile, tablet and desktop.
- PWA capabilities.
- Guest gameplay.
- Quiz-based interaction.
- Multiple game modes.
- Climate-related question repository.
- Immediate feedback after answering.
- Visual progression through a Resilience Kit.
- Accessibility features suitable for elderly users and users with different abilities.

The MVP should be ready to generate a public playable URL.

---

# 4. Main Gameplay Concept

The game combines elements inspired by:

- Kahoot (interactive quiz experience).
- Trivial-style progression.
- Educational serious games.
- Gamified learning platforms.

The main idea is that players answer climate-related questions and progressively build a virtual Resilience Kit.

Correct answers contribute to unlocking resilience elements.

Example:

Category:
Heat Resilience

Progress:
- Question 1: correct → 50%
- Question 2: correct → resilience element unlocked

The objective is not only to score points, but to provide learning feedback and increase climate resilience awareness.

---

# 5. Game Modes

## 5.1 Quiz Mode

A flexible learning mode.

Characteristics:

- Individual or group use.
- Users can select one or multiple categories.
- Users answer a sequence of questions.
- Immediate feedback after each answer.
- Suitable for self-learning and workshops.

---

## 5.2 Competition / Trivia Mode

A more gamified experience inspired by Trivial-style games.

Characteristics:

- Players complete resilience categories.
- Progress is represented visually.
- Completing categories unlocks Resilience Kit elements.
- Suitable for group activities.

---

## 5.3 Facilitator Mode

Designed for:

- Teachers.
- Workshop facilitators.
- Community leaders.
- Elderly care settings.

Characteristics:

- Facilitator controls progression.
- Suitable for projected/shared gameplay.
- Supports educational sessions and pilot activities.

---

# 6. Question Repository

The question repository will be developed following the JUSTSAFE question protocol.

Target repository:

- 600 validated questions.
- 2 difficulty levels:
  - Basic.
  - Challenge.

4 thematic categories:

1. Climate Science.
2. Extreme Weather.
3. Climate Justice.
4. Disinformation.

Each question should include:

- Unique identifier.
- Category.
- Difficulty level.
- Question statement.
- Four answer options.
- Correct answer.
- Educational explanation.
- Supporting source/reference.
- Validation status.

The application should not hard-code questions.

Questions must be stored separately from the application logic, allowing future updates and expansion.

Initial approach:

Content files:
- CSV/Excel for content creation and partner collaboration.
- JSON format for application consumption.

Future evolution:
- Database and backend management if required.

---

# 7. Users and Accounts

Initial MVP:

No mandatory registration.

Users should be able to play immediately as guests.

Reason:

- Reduce barriers for elderly users.
- Facilitate workshops.
- Avoid unnecessary configuration.

Future evolution:

Optional user accounts may be introduced to support:

- Personal profiles.
- Saved progression.
- Levels.
- Achievements.
- Statistics.
- Educational tracking.

The architecture should allow this evolution.

---

# 8. Technical Direction

Initial technology approach:

Frontend:
- React.
- TypeScript.
- Vite.
- Tailwind CSS.
- shadcn/ui components.

Architecture principles:

Separate:

## Core logic
Game rules, progression and scoring.

## Content layer
Questions, categories and translations.

## Presentation layer
Screens, components and user interaction.

Future compatibility:

The application should allow future integration of:

- Django backend.
- Database.
- User authentication.
- Analytics.
- Content management.

These are not part of the initial MVP.

---

# 9. Accessibility Principles

Accessibility is a key requirement.

The game should consider:

- Elderly users.
- Users with disabilities.
- Different digital literacy levels.
- Non-expert audiences.

Important principles:

- Large readable text.
- Clear navigation.
- Large touch targets.
- High contrast.
- Avoid dependence only on colours.
- Simple interaction flow.
- Clear feedback.
- Reduced cognitive complexity.

Accessibility should not be added at the end; it should guide design decisions from the beginning.

---

# 10. Development Workflow with AI Tools

The project uses different AI tools with different roles.

## ChatGPT

Role:
- Product thinking.
- Requirements.
- Architecture discussions.
- Prompt preparation.
- Reviewing decisions.

## Antigravity

Role:
- Architecture review.
- Technical audits.
- Strategic feedback.
- Detecting technical debt.

## Claude Code

Role:
- Daily implementation.
- Creating and modifying code.
- Testing.
- Debugging.

Development should always follow small controlled steps.

Avoid large automatic code generation.

---

# 11. Long-term Vision

Possible future evolution:

Phase 1:
MVP PWA game.

Phase 2:
More questions, languages, improved gameplay and pilot feedback integration.

Phase 3:
Backend:
- Django API.
- Database.
- User accounts.
- Profiles.
- Statistics.

Phase 4:
Advanced educational platform integration.

The first MVP should be designed as the foundation for this evolution, while keeping implementation simple and maintainable.