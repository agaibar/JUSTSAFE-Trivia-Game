// The Privacy Notice of JUSTSAFE Trivia, as data (legal text layer, see i18n/locale.ts):
// rendered by PrivacyNoticeContent, so it can be completed and translated without touching
// the interface. Email addresses and web addresses in the text become links there.
//
// It states only what the app really does and what Fundación Ibercivis has confirmed
// (controller details, DPO contact rgpd@ibercivis.es, the AEPD and Ibercivis' privacy
// policy: 2026-12-17). It deliberately does NOT state yet a legal basis, retention
// periods, a hosting location, processors or a parental-consent mechanism: those come from
// the data protection review (BACKLOG: GDPR; MVP_DECISIONS §17). The sections that review
// will complete are marked `toComplete` (internal only: nothing is shown for it).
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
  'This notice explains which personal data JUSTSAFE Trivia uses, why, and your rights. You can play without an account.'

// Read after a web address that opens in a new tab (screen readers).
export const PRIVACY_NOTICE_NEW_TAB = '(opens in a new tab)'

export const PRIVACY_NOTICE_SECTIONS: readonly PrivacyNoticeSection[] = [
  {
    id: 'controller',
    heading: 'Who is responsible for your data',
    paragraphs: [
      'Fundación Ibercivis (NIF G99330094), C. de la Corona de Aragón, 42, 50009 Zaragoza (Spain), is responsible for the personal data processed in JUSTSAFE Trivia. Fundación Ibercivis develops JUSTSAFE Trivia within the JUSTSAFE project, funded by the European Union.',
      'Data Protection Officer: rgpd@ibercivis.es.',
    ],
  },
  {
    id: 'guest',
    heading: 'Playing as a guest',
    paragraphs: [
      'As a guest you do not create an account and we do not ask for your name or email. Your nickname, statistics and recent games stay in this browser, on this device, and are not sent to us, except what a game on several devices needs (see below).',
    ],
  },
  {
    id: 'account',
    heading: 'If you create an account',
    bullets: [
      'Required: your email address and a password. The password is stored only in a protected, non-readable form.',
      'Optional: a display name.',
      'Recorded by the app: when the account was created and when you last signed in, whether your email address has been verified, and when you confirmed that you had read this notice and which version of it.',
    ],
  },
  {
    id: 'results',
    heading: 'Your game results',
    paragraphs: [
      'When you are signed in, we save the results of your games: type of game, mode, date, number of players, difficulty, questions answered, correct answers per category and whether you won. They do not include the texts of the questions or your individual answers.',
    ],
    bullets: [
      'Games on one device: saved when you finish the game. With several players on one device, only your results are saved; the other names typed stay on the device.',
      'Games on several devices: saved by our server when the game in the room ends, if you answered at least one question.',
    ],
  },
  {
    id: 'rooms',
    heading: 'Playing on several devices',
    paragraphs: [
      'To run the game, our server keeps the name you type to join the room, the questions asked, the answers given and when they were given. If you are signed in, your place in the room is linked to your account. During the game, everyone in the room sees your name, your progress and the answers you give. A nickname is enough: your real name is not needed.',
    ],
  },
  {
    id: 'device',
    heading: 'What stays on your device',
    paragraphs: [
      'This browser keeps your accessibility settings, your nickname, your statistics and your last games (with their questions, answers and the player names typed for them), so that you can review them, and, after you join a game on several devices, a code that lets this device return to that room. Anyone who uses this device and browser can see them. They stay until you delete them, for example by clearing this browser’s data for the app.',
    ],
  },
  {
    id: 'cookies',
    heading: 'Cookies',
    paragraphs: [
      'JUSTSAFE Trivia uses two technical cookies that it needs to work: one keeps you signed in, the other protects its forms against misuse. There are no advertising, analytics or tracking cookies, and what this browser keeps for the app is not used to follow you.',
    ],
  },
  {
    id: 'purpose',
    heading: 'Why we use your data',
    bullets: [
      'To create your account and let you sign in, verify your email address, recover your password and delete your account.',
      'To save your progress and results and show them in your profile.',
      'To run games on several devices.',
      'To keep the service secure, for example by limiting repeated attempts and protecting its forms.',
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
      'We do not ask for your age, your school or your real name. JUSTSAFE Trivia has no advertising, uses no analytics or tracking services from other companies, and does not use your data for profiling.',
    ],
  },
  {
    id: 'security',
    heading: 'How your data are protected',
    bullets: [
      'Your password, and the code that lets a device return to a room, are stored on our server only in a protected, non-readable form.',
      'Repeated attempts to sign in, to create accounts or to join rooms are limited for a short time. The connection information used for this is not stored with your account or your games.',
      'Like most websites, the servers that host JUSTSAFE Trivia may record technical information about each connection, such as the IP address and the time, to keep the service running and secure.',
    ],
  },
  {
    id: 'retention',
    heading: 'How long we keep your data',
    paragraphs: [
      'How long each kind of data is kept has not been set yet. For now, your account and the results saved with it are kept until you delete your account, and the data of games on several devices stay on our server: they are not deleted automatically yet.',
    ],
    bullets: [
      'You can delete your account at any time from your profile: this deletes your account and the results saved with it. The names and answers you gave in rooms are no longer linked to your account.',
      'Aggregated figures that do not identify anyone are not personal data, and may be kept for the evaluation and reports of the project.',
    ],
    toComplete: true,
  },
  {
    id: 'rights',
    heading: 'Your rights',
    paragraphs: [
      'You can ask to access your personal data, to correct or delete it, to restrict or object to its processing, and to receive it in a portable format, by writing to rgpd@ibercivis.es. You can also delete your account yourself from your profile.',
      'If you think your data have not been handled properly, you can complain to the Spanish Data Protection Agency (AEPD, https://www.aepd.es/) or to the data protection authority where you live.',
    ],
  },
  {
    id: 'contact',
    heading: 'Contact and more information',
    paragraphs: [
      'For any question about your data, write to the Data Protection Officer of Fundación Ibercivis at rgpd@ibercivis.es.',
      'More about privacy at Fundación Ibercivis: https://ibercivis.es/politica-de-privacidad/',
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
