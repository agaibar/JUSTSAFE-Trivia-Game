# JUSTSAFE Trivia Game

# Software Design Specification (SDD)

Version: 1.0

Status: Draft – requirements baseline


---

# 1. Purpose and Scope

This Software Design Specification (SDD) defines the software requirements and product behaviour for the JUSTSAFE Trivia Game developed under WP5 Task 5.1.

The document specifies what the application must achieve, including:

- platform requirements;
- gameplay functionality;
- user interaction flows;
- accessibility requirements;
- content requirements;
- future extensibility considerations.

This document does not define the final technical implementation. Technical architecture decisions are described separately in the Technical Design Document (TAD).


---

# 2. Product Overview

JUSTSAFE Trivia Game is a serious climate resilience learning game.

The objective is to transform climate knowledge acquisition into an engaging experience where users:

1. Answer climate-related questions.
2. Receive immediate educational feedback.
3. Improve their understanding of climate risks and resilience.
4. Progressively build a virtual Resilience Kit.

The product combines:

- climate literacy;
- educational gaming;
- accessibility;
- participatory learning;
- resilience awareness.

The application should support both individual learning and facilitated community activities.


---

# 3. Platform and Access Model

## 3.1 Platform

The MVP will be developed as a Progressive Web Application (PWA).

Users should access the game through:

- a web URL;
- QR codes distributed during workshops;
- modern desktop, tablet and mobile browsers.

The MVP will not require:

- installation from Google Play or Apple App Store;
- mandatory user accounts;
- authentication.


## 3.2 Access Model

The default MVP access model is guest access.

Users can start playing immediately without registration.

Future versions may introduce:

- user accounts;
- saved progression;
- personalised learning;
- analytics;
- user profiles.

The MVP architecture must allow these future extensions without redesigning the core game experience.


---

# 4. Target Users and Demonstration Contexts

The game is designed for multiple audiences.

## 4.1 Elderly and Vulnerable Groups

The application must support users with:

- lower digital literacy;
- accessibility needs;
- mobility impairments;
- different levels of climate knowledge.

The interface must prioritise:

- simplicity;
- readability;
- clear navigation;
- low cognitive complexity.


## 4.2 Students and Educational Communities

The game should support:

- classroom activities;
- climate literacy learning;
- group discussions;
- educational workshops.


## 4.3 Facilitators

Facilitators include:

- teachers;
- workshop leaders;
- community organisers.

The application must support guided sessions using shared screens.


## 4.4 Demo 4 Contexts

### Demo 4a – Žilina, Slovakia

Target users:

- rural and peri-urban elderly populations;
- users with mobility limitations.

Main climate topics:

- floods;
- heatwaves.

Expected usage:

- facilitator-supported sessions;
- community workshops.


### Demo 4b – Chios, Greece

Target users:

- students;
- school communities.

Main climate topics:

- heatwaves;
- urban heat island effects.

Expected usage:

- classroom-based activities.


---

# 5. Core Product Requirements

## 5.1 Question-Based Gameplay

The application must provide:

- multiple-choice questions;
- four answer options;
- one correct answer.

After each answer, users receive:

- correctness indication;
- explanation;
- educational takeaway;
- source/reference when available.


The objective is learning rather than only scoring.


---

# 5.2 Question Repository

The game must support an expandable question repository.

Target repository:

- minimum 600 validated questions.

Distribution:

- 300 Basic questions;
- 300 Challenge questions.

Categories:

- 150 questions per category.


The four thematic categories are:

## Climate Science

Resilience area:

Climate Knowledge


## Extreme Weather

Resilience area:

Adaptation Actions


## Climate Justice

Resilience area:

Inclusive Resilience


## Disinformation

Resilience area:

Climate Awareness


Questions must be stored independently from application logic.

The MVP may initially use a representative validated subset while supporting future expansion.


---

# 5.3 Question Creation and Validation Workflow

The repository follows the AGORA Quiz Question Repository approach.

The workflow includes:

1. Review of existing AGORA Quiz questions.
2. Selection of reusable questions.
3. Adaptation to the new categories and difficulty levels.
4. Creation of new questions.
5. Partner review and validation.
6. Translation and language checks.

Validation partners:

- UAEGEAN;
- UNIZA.

Validation must consider:

- scientific accuracy;
- clarity;
- difficulty appropriateness;
- accessibility;
- inclusiveness;
- sensitivity regarding gender, disability and diversity.


---

# 6. Game Modes

The application includes exactly three game modes.


## 6.1 Quiz Mode

Purpose:

Individual learning or small group study.

Features:

- category selection;
- difficulty selection;
- question sequence;
- educational feedback;
- Resilience Kit progression.


---

## 6.2 Personal Trivia Challenge Mode

Purpose:

Provide a more gamified personal challenge.

Features:

- challenge progression;
- category achievements;
- Resilience Kit unlocking.

The MVP does not include:

- online multiplayer;
- rankings;
- leaderboards.


---

## 6.3 Facilitator Mode

Purpose:

Support workshops, classrooms and community sessions.

Features:

- facilitator-controlled setup;
- category selection;
- question presentation;
- guided discussion;
- shared-screen experience.


The MVP does not include:

- facilitator accounts;
- dashboards;
- participant management.


---

# 7. Resilience Kit Mechanics

The Resilience Kit is a central gameplay mechanic.

Correct answers contribute to resilience progression.

Users unlock visual resilience elements representing:

- knowledge;
- adaptation actions;
- preparedness tools.

The MVP implementation includes:

- progress tracking;
- visual unlocking;
- final resilience summary.

The MVP does not require:

- complex simulations;
- advanced reward systems.


---

# 8. Accessibility and Inclusivity Requirements

Accessibility is a core requirement.

The application should align with WCAG 2.2 principles.

Requirements include:

- large readable text;
- high contrast;
- minimum 44x44px touch targets;
- keyboard accessibility;
- screen reader compatibility;
- non-colour-only information;
- simple interaction flows;
- reduced cognitive complexity.

The design must consider:

- elderly users;
- people with disabilities;
- users with different digital literacy levels.


---

# 9. Core Gameplay & User Flow

The following flow represents the common gameplay loop shared across Quiz Mode, Personal Trivia Challenge Mode and Facilitator Mode.

The same core engine manages:

- question delivery;
- answer evaluation;
- educational feedback;
- Resilience Kit progression.

```mermaid
flowchart TD

A[User / Group Arrives] --> B[Welcome Screen]

B --> C[Select Mode:<br/>Quiz | Personal Trivia Challenge | Facilitator]

C --> D[Select Category:<br/>Single Category or Mixed Categories]

D --> E[Select Difficulty:<br/>Basic | Challenge]

E --> F[Display Question<br/>and 4 Answer Options]

F --> G[User / Group / Facilitator Selects Answer]

G --> H{Correct Answer?}

H -->|Yes| I[Update Resilience Kit Progress<br/>and Unlock Elements]

H -->|No| J[Maintain Current Resilience Kit Progress]

I --> O[Display Result,<br/>Explanation and Practical Takeaway]

J --> O

O --> K{More Questions?}

K -->|Yes| L[Advance Question]

L --> F

K -->|No| M[Results Summary<br/>and Resilience Kit Showcase]

M --> N[Replay | Select New Topic | Review Kit]