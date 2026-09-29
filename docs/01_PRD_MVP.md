# JUSTSAFE Trivia Game

# Product Requirements Document (PRD) – MVP Specification

Version: 1.0

Status: Draft – MVP definition baseline


---

# 1. Product Vision

JUSTSAFE Trivia Game is a serious climate resilience learning game developed within JUSTSAFE WP5 Task 5.1.

The objective is to create an accessible and engaging digital experience where users learn about climate risks, climate adaptation and resilience by answering validated questions, receiving educational feedback and progressively building a virtual Resilience Kit.

The MVP should demonstrate the complete educational game loop:

Question → Learning → Progression → Resilience Building


The product should not be considered a simple quiz application. The Resilience Kit progression, educational explanations and accessibility principles are core elements that transform the experience into a serious game.


---

# 2. Target Users

The MVP targets multiple audiences:

## Elderly users and vulnerable groups

Mainly related to Demo 4 activities.

Requirements:

- simple interaction flow;
- no mandatory registration;
- accessible interface;
- large readable elements;
- low digital complexity.


## Students and educational communities

Requirements:

- engaging interaction;
- climate literacy learning;
- classroom compatibility;
- facilitator support.


## Facilitators

Including:

- teachers;
- workshop organisers;
- community leaders.

Requirements:

- ability to guide sessions;
- shared-device usage;
- presentation-friendly gameplay.


---

# 3. Platform Definition

The MVP will be developed as a Progressive Web Application (PWA).

Users should access the game through:

- browser link;
- QR code;
- optional installation on device home screen.

The MVP will not require:

- app store installation;
- mandatory user accounts;
- backend infrastructure.


The architecture should allow future evolution towards:

- backend services;
- databases;
- authentication;
- user profiles;
- analytics.


---

# 4. Core Gameplay Loop

The MVP gameplay experience:

1. User starts the game.
2. User selects a game mode.
3. User selects categories and difficulty.
4. User answers climate questions.
5. User receives immediate feedback.
6. Correct answers increase resilience progress.
7. User unlocks Resilience Kit elements.
8. User receives a final summary.


The purpose is to combine learning and progression rather than only measuring scores.


---

# 5. MVP Features

## 5.1 Question-based Gameplay

Included:

- multiple-choice questions;
- four answer options;
- one correct answer;
- educational feedback.

Each answer should provide:

- correct/incorrect information;
- explanation;
- learning message;
- source/reference when available.


---

# 5.2 Question Repository

The application must support the future complete question repository.

Target:

- minimum 600 validated questions.

Structure:

Two difficulty levels:

- Basic;
- Challenge.


Four thematic categories:

1. Climate Science.
2. Extreme Weather.
3. Climate Justice.
4. Disinformation.


Questions must remain independent from application logic.

The MVP should work with a representative validated subset while supporting future expansion to 600+ questions.


---

# 5.3 Resilience Kit Progression

The Resilience Kit is a core MVP feature.

Users progressively build climate resilience knowledge through gameplay.

Example:

A category represents a resilience area.

Correct answers contribute to progression.

When thresholds are reached, users unlock resilience elements.


Initial implementation:

- simplified progression;
- visual feedback;
- no complex simulation.

The Resilience Kit should communicate learning achievements rather than only numerical scores.


---

# 6. Game Modes

## 6.1 Quiz Mode

Purpose:

Individual or group learning.

Features:

- category selection;
- difficulty selection;
- question sequence;
- feedback;
- resilience progression;
- final summary.


---

## 6.2 Trivia Challenge Mode

Purpose:

Provide a more gamified challenge experience.

Included in MVP:

- personal challenge mode;
- completion goals;
- progression through resilience elements.

Not included:

- online multiplayer;
- rankings;
- leaderboards.


---

## 6.3 Facilitator Mode

Purpose:

Support workshops, classrooms and community activities.

MVP features:

- select categories;
- select number of questions;
- start guided session;
- display questions for shared use.

Not included:

- facilitator accounts;
- dashboards;
- participant management.


---

# 7. Accessibility Requirements

Accessibility is a transversal requirement.

The MVP should consider:

- elderly users;
- users with disabilities;
- different digital literacy levels.


Principles:

- large readable text;
- clear navigation;
- high contrast;
- large interaction elements;
- avoid colour-only information;
- simple language;
- reduced cognitive complexity.


Accessibility should guide all design and development decisions.


---

# 8. MVP Screens

Initial screen set:

## Welcome Screen

Purpose:

Introduce the game.

Elements:

- JUSTSAFE branding;
- explanation;
- start button.


## Mode Selection

Options:

- Quiz Mode;
- Trivia Challenge Mode;
- Facilitator Mode.


## Category Selection

Four climate categories.


## Difficulty Selection

Options:

- Basic;
- Challenge.


## Question Screen

Contains:

- question;
- answers;
- progress indicator.


## Feedback Screen

Contains:

- result;
- explanation;
- educational message.


## Resilience Kit Screen

Shows:

- unlocked elements;
- progress;
- remaining objectives.


## Results Screen

Shows:

- completed challenge;
- resilience progress;
- achievements.


---

# 9. Data Requirements

Initial entities:

## Question

Fields:

- id;
- category;
- difficulty;
- question text;
- answer options;
- correct answer;
- explanation;
- source reference;
- validation status.


## Category

Fields:

- id;
- name;
- description;
- resilience area.


## Resilience Element

Fields:

- id;
- name;
- description;
- category;
- unlock condition.


## Game Session

Fields:

- mode;
- selected categories;
- difficulty;
- progress;
- unlocked elements.


User profiles are future scope.


---

# 10. Explicitly Outside MVP Scope

The following are postponed:

## User accounts

Future:

- profiles;
- saved progress;
- achievements;
- history.


## Backend and database

Future:

- Django backend;
- APIs;
- database storage.


## Content Management System

Future:

- question editing interface;
- partner management.


## Multiplayer

Future:

- online sessions;
- synchronised gameplay.


## Analytics platform

Future:

- advanced user analytics;
- learning dashboards.


---

# 11. Technical Principles

The MVP should follow:

- modular architecture;
- separation between content, game logic and interface;
- accessibility-first design;
- maintainability;
- future extensibility.


Main layers:

Content

↓

Game Engine

↓

User Interface


---

# 12. MVP Success Criteria

The MVP is successful when:

- users can access the game through a web URL;
- users can complete a gameplay session;
- questions work correctly;
- educational feedback is displayed;
- resilience progression is visible;
- accessibility principles are implemented;
- Demo 4 pilot activities can use the application.


---

# Final MVP Definition

JUSTSAFE Trivia Game MVP is:

An accessible Progressive Web serious game where users learn about climate resilience through validated questions, receive educational feedback and progressively build a virtual Resilience Kit.

The MVP prioritises educational value, accessibility and maintainability over complex social or competitive features.