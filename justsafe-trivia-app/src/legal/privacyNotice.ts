// The Privacy Notice of JUSTSAFE Trivia, as data (legal text layer, see i18n/locale.ts):
// rendered by PrivacyNoticeContent, so it can be completed and translated without touching
// the interface.
//
// MVP DRAFT. It states only what the app really does today and what Fundación Ibercivis
// has confirmed. It deliberately does NOT state a legal basis, retention periods, a DPO,
// a postal address, contact details or a parental-consent mechanism: those come from the
// project's data protection review (BACKLOG: GDPR). Sections still waiting for that review
// are marked `pending`, and the interface labels them.
//
// When the text changes, also change PRIVACY_NOTICE_VERSION in account/accountText.ts and
// in backend/accounts/services.py (the version each account acknowledged is stored).

export type PrivacyNoticeSection = {
  id: string
  heading: string
  paragraphs?: readonly string[]
  bullets?: readonly string[]
  // Waiting for the data protection review: labelled "To be confirmed".
  pending?: boolean
}

export const PRIVACY_NOTICE_DRAFT_TITLE = 'Draft for the MVP — pending data protection review'
export const PRIVACY_NOTICE_DRAFT_TEXT =
  'This is a first, simple version of the Privacy Notice of JUSTSAFE Trivia. Some points are still being decided with the project and will be completed before the app is used outside testing.'
export const PRIVACY_NOTICE_PENDING_LABEL = 'To be confirmed'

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
    heading: 'Which data we collect',
    paragraphs: [
      'We collect only the minimum personal data needed for each feature. You can play without an account.',
    ],
    bullets: [
      'If you create an account: your email address and your password (stored only in a protected, non-readable form), and the display name, if you choose to add one.',
      'The results of the games you finish while signed in (type of game, mode, date, number of players, difficulty, questions answered and correct answers per category, and whether you won). These saved results do not include the texts of the questions or your individual answers.',
      'A session cookie, only to keep you signed in.',
      'The date on which you read the Privacy Notice, and its version.',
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
    heading: 'Playing with several devices',
    paragraphs: [
      'To run a game with several devices, our server keeps the name you type to join the room and the answers given in that room. Use a nickname: your real name is not needed.',
    ],
  },
  {
    id: 'device',
    heading: 'What stays on this device',
    paragraphs: [
      'This browser keeps your accessibility settings, your nickname, your statistics and your last games (with their questions, answers and the player names typed for that game), so that you can review them. Anyone using this device and browser can see them.',
    ],
  },
  {
    id: 'purpose',
    heading: 'Why we use your data',
    bullets: [
      'To create your account and let you sign in, recover your password and delete your account.',
      'To save your progress and results and show them in your profile.',
      'To run games with several devices.',
    ],
  },
  {
    id: 'minimisation',
    heading: 'Data we do not need',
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
    pending: true,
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
      'To ask a question about your data or to exercise your rights, contact Fundación Ibercivis. Contact details will be added here before the app is used outside testing.',
    ],
    pending: true,
  },
  {
    id: 'minors',
    heading: 'Children and young people',
    paragraphs: [
      'The participation of minors and the specific conditions of consent will be determined in accordance with the legal requirements and the requirements of the project.',
    ],
    pending: true,
  },
  {
    id: 'changes',
    heading: 'Changes to this notice',
    paragraphs: [
      'This notice will be completed and updated. Each version has its own number, shown below.',
    ],
  },
]
