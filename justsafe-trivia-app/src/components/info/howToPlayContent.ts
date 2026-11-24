// How to play content as data, used both for the page and for its read-aloud text,
// so the two never diverge. It describes only what the current game supports; a
// future game mode adds its own short section to SECTIONS.
import { Backpack, Lightbulb, MessageCircleQuestion, TrendingUp, type LucideIcon } from 'lucide-react'
import { FEEDBACK_AUTO_ADVANCE_ENABLED, FEEDBACK_AUTO_ADVANCE_SECONDS } from '@/core/feedbackTiming'

export const TITLE = 'How to play'

export const INTRO =
  'JUSTSAFE Trivia helps you learn how to stay safe in a changing climate. There are no points to win: every question is a chance to learn.'

export type Step = { title: string; text: string; icon: LucideIcon }

export const STEPS: Step[] = [
  {
    title: 'Answer',
    text: 'Read the question, choose one of the four answers, then press Confirm answer. You can change your choice until you confirm.',
    icon: MessageCircleQuestion,
  },
  {
    title: 'Learn',
    // The automatic continue is switched off for the MVP (FEEDBACK_AUTO_ADVANCE_ENABLED).
    text: FEEDBACK_AUTO_ADVANCE_ENABLED
      ? 'See if you were right, the correct answer and what to remember. After a short while the game goes on by itself; you can continue sooner, or stay on the screen as long as you need.'
      : 'See if you were right, the correct answer and what to remember. Take your time: the game goes on when you press Next.',
    icon: Lightbulb,
  },
  { title: 'See your progress', text: 'Each answer moves your learning forward.', icon: TrendingUp },
  {
    title: 'Build your Resilience Kit',
    text: 'Your kit has four pieces, one for each category. Correct answers build them.',
    icon: Backpack,
  },
]

export const CATEGORIES_HEADING = 'The four categories'
export const CATEGORIES_INTRO =
  'Questions are grouped into four topics. Each one builds an area of your Resilience Kit.'

export type Section = { id: string; heading: string; paragraphs: string[] }

export const SECTIONS: Section[] = [
  {
    id: 'kit',
    heading: 'Your Resilience Kit',
    paragraphs: [
      'Your kit collects practical knowledge that helps you prepare for climate risks. It has four pieces, one for each category. Each correct answer builds the piece of its category; answer all the questions of a category correctly to complete its piece.',
    ],
  },
  {
    id: 'trivia-final',
    heading: 'Trivia: the final question',
    paragraphs: [
      'In Trivia, roll the die to get a category, then answer its question. Each piece of your Kit has two parts; a correct answer earns one.',
      'With all four pieces, your next turn rolls the final die: its faces are hidden until it lands on a category, with no Choose face. Answer that final question correctly to complete your Resilience Kit and finish the game. If you miss it, you keep your four pieces: the game goes on as after any answer, and your next turn brings a new final question. With several players, the first to answer their final question correctly completes the Kit first.',
    ],
  },
  {
    id: 'one-device',
    heading: 'Multiplayer on one device',
    paragraphs: [
      '2 to 4 players take turns on the same device. Each player answers their own questions and builds their own Resilience Kit. At the end, everyone sees their own results.',
    ],
  },
  {
    id: 'time',
    heading: 'Time per question',
    paragraphs: [
      'In Single Player and on one device, the set-up lets you choose a time per question: no limit (the default), or 30, 40, 50 or 60 seconds. The time left is shown under the question.',
      'When the time runs out, the answer counts as wrong, even if you had chosen one without confirming it, and the correct answer and what to remember are shown. The time starts when the question appears, also while it is read aloud. It stops only while the menu, Accessibility, How to play or the leave question is open, or while the app is in the background or the screen is locked.',
    ],
  },
  {
    id: 'continue',
    heading: 'After each answer',
    paragraphs: [
      FEEDBACK_AUTO_ADVANCE_ENABLED
        ? `The result and what to learn stay on the screen, then the game goes on by itself after ${FEEDBACK_AUTO_ADVANCE_SECONDS} seconds. When they are read aloud, the ${FEEDBACK_AUTO_ADVANCE_SECONDS} seconds start after the reading. Press the Next button to go on sooner, or Stay on this screen to take your time. You can turn this off in Accessibility.`
        : 'In Single Player and on one device, the result and what to learn stay on the screen as long as you need. Press the Next button, at the end of the explanation, when you are ready.',
      'On several devices the room goes on for everyone at the same time. Only the player whose turn it is can continue sooner or stay. Every question can be reviewed later in Questions and answers, in your Profile.',
    ],
  },
  {
    id: 'multi-device',
    heading: 'Multiplayer on several devices',
    paragraphs: [
      'One player creates a room and becomes its host. The others join from their own phone, tablet or computer: scan the QR code, open the link, or type the room code. Everyone types their own name; two players may use the same name, and the room tells them apart with a letter, like María (A) and María (B).',
      'The game starts when every place is taken and the host presses Start game. Before the start, anyone can leave and someone else can take their place; if the host leaves, the room closes. You do not need an account to play.',
      'Before the start, the host can remove a player who joined by mistake; that player can join again with the code. When creating the room, the host can turn on Facilitator mode: they run the session from their device and do not play, and every place is for the players.',
      'In Trivia, players take turns in the order they joined, the host first. Every device shows the same game, but only the player whose turn it is can roll, choose and answer; the others watch and learn too. A correct answer lets you roll again; a wrong answer passes the turn.',
      'If the room has a time limit, the time left is shown under the question. When it runs out, the answer counts as wrong, the correct answer is shown and the turn passes.',
      'A facilitator finds the session in their Profile, under Recent games, marked Facilitator: every player’s questions and answers can be reviewed there. It is not counted as a game they played.',
      'If your device loses the connection, come back within 30 seconds to keep your turn. After that, your turns are skipped until you are back, and you play again at your next turn. The game ends as soon as a player answers their final question correctly; each device then shows the results.',
    ],
  },
  {
    id: 'accessibility',
    heading: 'Listen and Accessibility',
    paragraphs: [
      'Press Listen to hear a question, or the result and what to learn after you confirm your answer.',
      `Accessibility, at the top of every screen, lets you make text larger, turn on high contrast, or have questions read aloud automatically. It also turns game sounds on or off (short sounds for the die — with a small accent for the category it lands on —, your answers, rewards, the complete Kit and the end of the game; everything they mark is also shown)${FEEDBACK_AUTO_ADVANCE_ENABLED ? ', and the automatic continue after each answer' : ''}.`,
      'While you play, the screen stays on where the browser allows it.',
    ],
  },
  {
    id: 'menu',
    heading: 'The menu',
    paragraphs: [
      'During a round, Menu pauses the game. From there you can continue, open Accessibility, read these instructions or leave the round.',
    ],
  },
]

// Natural reading order of the page.
export function howToPlaySpeech(categoryNames: string[]): string[] {
  const list =
    categoryNames.length > 1
      ? `${categoryNames.slice(0, -1).join(', ')} and ${categoryNames.at(-1)}`
      : categoryNames.join('')
  return [
    `${TITLE}.`,
    INTRO,
    ...STEPS.map((step, index) => `Step ${index + 1}. ${step.title}. ${step.text}`),
    `${CATEGORIES_HEADING}: ${list}. ${CATEGORIES_INTRO}`,
    ...SECTIONS.flatMap((section) => [`${section.heading}.`, ...section.paragraphs]),
  ]
}

// The mark beside a category that has questions now.
export const AVAILABLE_NOW = 'Available now'
