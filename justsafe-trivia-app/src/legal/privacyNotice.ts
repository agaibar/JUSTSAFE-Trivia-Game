// The Privacy Notice of JUSTSAFE Trivia, as data (legal text layer, see i18n/locale.ts):
// rendered by PrivacyNoticeContent, so it can be completed and translated without touching
// the interface.
//
// It states only what the app really does and what Fundación Ibercivis has confirmed. It
// deliberately does NOT state a legal basis, retention periods, a DPO, a postal address,
// a hosting or storage location, processors or a parental-consent mechanism: those come
// from the project's data protection review (BACKLOG: GDPR; MVP_DECISIONS §17). The
// sections that review will complete are marked `toComplete` (internal only: nothing is
// shown for it): the retention periods per kind of data go in `retention`, the conditions
// for minors in `minors`. The contact address (`contact`): ethics@ibercivis.es (2026-12-15;
// info@ibercivis.es until then), given by Fundación Ibercivis.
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
      'Two technical cookies that the app needs to work: one keeps you signed in, the other protects the app’s forms against misuse. There are no advertising, analytics or tracking cookies.',
      'The date on which you confirmed that you had read this notice, and which version of it you read.',
    ],
  },
  {
    id: 'guest',
    heading: 'Playing as a guest',
    paragraphs: [
      'As a guest you do not create an account and we do not ask for your name or email. Your nickname, statistics and recent games stay in this browser, on this device, and are not sent to us (except what a game on several devices needs, described below).',
    ],
  },
  {
    id: 'rooms',
    heading: 'Playing on several devices',
    paragraphs: [
      'To run a game on several devices, our server keeps the name you type to join the room, the questions asked and the answers given in that room, and when they were given. If you are signed in, your place in the room is linked to your account. A nickname is enough: your real name is not needed.',
    ],
  },
  {
    id: 'device',
    heading: 'What stays on your device',
    paragraphs: [
      'This browser keeps your accessibility settings, your nickname, your statistics and your last games (with their questions, answers and the player names typed for them), so that you can review them, and, after you join a game on several devices, a code that lets this device return to that room. Anyone who uses this device and browser can see them.',
    ],
  },
  {
    id: 'purpose',
    heading: 'Why we use your data',
    bullets: [
      'To create your account and let you sign in, recover your password and delete your account.',
      'To save your progress and results and show them in your profile.',
      'To run games on several devices.',
      'To evaluate how the game is used within the JUSTSAFE project and report on it, only with aggregated figures that do not identify anyone (for example, how many games were played, or how many questions were answered correctly in each category).',
    ],
  },
  {
    id: 'education',
    heading: 'Use in schools and educational activities',
    paragraphs: [
      'JUSTSAFE Trivia can be used in class and in other educational activities, often led by a teacher or a facilitator. Students can play as guests, without an account: then nothing about them is sent to us, except what a game on several devices needs.',
    ],
  },
  {
    id: 'minors',
    heading: 'Children and young people',
    paragraphs: [
      'Children and young people may use the game, mainly in educational activities. Having an email address, creating an account, reading this notice or confirming that you have read it does not show a person’s age, and is not the consent of a parent or legal guardian.',
      'The participation of minors and the specific conditions of consent are determined in accordance with the legal requirements and the requirements of the project.',
    ],
    toComplete: true,
  },
  {
    id: 'minimisation',
    heading: 'Data we do not collect',
    paragraphs: [
      'We do not ask for data simply because it would be easy to store: we do not ask for your age, your school or your real name. JUSTSAFE Trivia has no advertising, uses no analytics or tracking services from other companies, and does not use your data for profiling.',
    ],
  },
  {
    id: 'security',
    heading: 'How your data are protected',
    bullets: [
      'Your password, and the code that lets a device return to a room, are stored on our server only in a protected, non-readable form.',
      'Repeated attempts to sign in, to create accounts or to join rooms are limited for a short time. The connection information used for this is not stored with your account or your games.',
      'Figures used to evaluate the game are aggregated, so that they do not identify anyone.',
    ],
  },
  {
    id: 'retention',
    heading: 'How long we keep your data',
    paragraphs: [
      'We do not keep personal data indefinitely: only for as long as it is needed for the purposes described in this notice and, where applicable, for the periods required by law and by the obligations of the project.',
    ],
    bullets: [
      'You can delete your account at any time from your profile: this deletes your account and the results saved with it.',
      'What stays on your device is kept there until you delete it, for example by clearing this browser’s data for the app.',
      'Aggregated figures that do not identify anyone are not personal data, and may be kept for the evaluation and reports of the project.',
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
      'To ask a question about your data or to exercise your rights, contact Fundación Ibercivis, the organisation responsible for JUSTSAFE Trivia, at ethics@ibercivis.es.',
    ],
  },
  {
    id: 'acknowledgement',
    heading: 'About this notice',
    paragraphs: [
      'This notice informs you about how your data are used. When you create an account, you confirm that you have read it. That confirmation is not a consent to any use of your data not described here, and it is not the consent of a parent or legal guardian.',
    ],
  },
]
