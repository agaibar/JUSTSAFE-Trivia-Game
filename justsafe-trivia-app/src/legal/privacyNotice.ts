// The Privacy Notice of JUSTSAFE Trivia, as data (legal text layer, see i18n/locale.ts):
// rendered by PrivacyNoticeContent, so it can be completed and translated without touching
// the interface.
//
// It states only what the app really does and what Fundación Ibercivis has confirmed. It
// deliberately does NOT state a legal basis, retention periods, a DPO, a postal address,
// contact details or a parental-consent mechanism: those come from the project's data
// protection review (BACKLOG: GDPR). The sections that review will complete are marked
// `toComplete` (internal only: nothing is shown for it).
//
// When the text changes, also change PRIVACY_NOTICE_VERSION in account/accountText.ts and
// in backend/accounts/services.py (the version each account acknowledged is stored).
// No date or version is shown in the notice itself.

export type PrivacyNoticeSection = {
  id: string
  heading: string
  paragraphs?: readonly string[]
  bullets?: readonly string[]
  // To be completed after the data protection review (not shown).
  toComplete?: boolean
}

export const PRIVACY_NOTICE_INTRO =
  'This notice explains which personal data JUSTSAFE Trivia uses, why, and the choices you have. You can play without an account.'

export const PRIVACY_NOTICE_SECTIONS: readonly PrivacyNoticeSection[] = [
  {
    id: 'controller',
    heading: 'Who is responsible for your data',
    paragraphs: [
      'Fundación Ibercivis is responsible for the personal data processed in JUSTSAFE Trivia. JUSTSAFE Trivia is developed by Fundación Ibercivis within the JUSTSAFE project, funded by the European Union.',
    ],
  },
  {
    id: 'data',
    heading: 'The data we collect',
    paragraphs: ['We collect only the personal data needed for each feature.'],
    bullets: [
      'If you create an account: your email address, your password (stored only in a protected, non-readable form) and, if you choose to add one, a display name.',
      'The results of the games you finish while signed in: type of game, mode, date, number of players, difficulty, questions answered and correct answers per category, and whether you won. They do not include the texts of the questions or your individual answers.',
      'A session cookie, only to keep you signed in.',
      'The date on which you read this notice, and its version.',
    ],
  },
  {
    id: 'guest',
    heading: 'Playing as a guest',
    paragraphs: [
      'As a guest you do not create an account and we do not ask for your name or email. Your nickname, statistics and recent games stay in this browser, on this device, and are not sent to us.',
    ],
  },
  {
    id: 'rooms',
    heading: 'Playing on several devices',
    paragraphs: [
      'To run a game on several devices, our server keeps the name you type to join the room and the answers given in that room. A nickname is enough: your real name is not needed.',
    ],
  },
  {
    id: 'device',
    heading: 'What stays on your device',
    paragraphs: [
      'This browser keeps your accessibility settings, your nickname, your statistics and your last games (with their questions, answers and the player names typed for them), so that you can review them. Anyone who uses this device and browser can see them.',
    ],
  },
  {
    id: 'purpose',
    heading: 'Why we use your data',
    bullets: [
      'To create your account and let you sign in, recover your password and delete your account.',
      'To save your progress and results and show them in your profile.',
      'To run games on several devices.',
    ],
  },
  {
    id: 'minimisation',
    heading: 'Data we do not collect',
    paragraphs: [
      'We do not ask for data simply because it would be easy to store. JUSTSAFE Trivia has no advertising and does not use your data for analytics or profiling.',
    ],
  },
  {
    id: 'retention',
    heading: 'How long we keep your data',
    paragraphs: [
      'We keep your data only for as long as it is needed for the purpose for which it was collected and, where applicable, for the periods required by law and by the obligations of the project. You can delete your account at any time from your profile: this deletes your account and the results saved with it.',
    ],
    toComplete: true,
  },
  {
    id: 'rights',
    heading: 'Your rights',
    paragraphs: [
      'You can ask to access your personal data, to correct it, to delete it, to restrict or object to its processing, and to receive it in a portable format. You can also complain to the competent data protection authority.',
    ],
  },
  {
    id: 'contact',
    heading: 'Contact',
    paragraphs: [
      'To ask a question about your data or to exercise your rights, contact Fundación Ibercivis, the organisation responsible for JUSTSAFE Trivia.',
    ],
    toComplete: true,
  },
  {
    id: 'minors',
    heading: 'Children and young people',
    paragraphs: [
      'The participation of minors and the specific conditions of consent are determined in accordance with the legal requirements and the requirements of the project.',
    ],
    toComplete: true,
  },
  {
    id: 'changes',
    heading: 'Changes to this notice',
    paragraphs: ['We may update this notice.'],
  },
]
