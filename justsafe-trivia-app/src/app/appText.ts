// The app's own wording — its frame (header, dialogs, menus), Home and the Multiplayer
// screen — in one place (interface text: see src/i18n/), so a future translation never
// touches the components. Game wording lives with each game (quizText, triviaText,
// lobbyText); legal texts in src/legal/.

// Words shared by many screens.
export const COMMON_TEXT = {
  back: 'Back',
  done: 'Done',
  close: 'Close',
  cancel: 'Cancel',
  continue: 'Continue',
  menu: 'Menu',
  accessibility: 'Accessibility',
  howToPlay: 'How to play',
  about: 'About',
  backToStart: 'Back to start',
  playAgain: 'Play again',
} as const

export const APP_TEXT = {
  // The logo button's name (the logo image itself has no text).
  homeButton: 'JUSTSAFE Trivia, home',
  loadingQuestions: 'Loading questions…',
  loadFailed: 'Sorry, the game could not be loaded.',
  startFailed: 'Sorry, the game could not be started.',
  backToApp: 'Back to JUSTSAFE Trivia',
} as const

// The menus: outside a round (Welcome), in a round (pause), and the logo during a game.
export const MENU_TEXT = {
  gamePaused: 'Game paused',
  gamePausedDescription: 'Your progress in this round is kept while the game is paused.',
  leaveRound: 'Leave round',
  leaveRoundTitle: 'Leave this round?',
  leaveRoundDescription:
    'You will return to the start screen. Your answers and the Resilience Kit elements unlocked in this round are not saved.',
  leaveGameTitle: 'Leave this game?',
  leaveGameDescription: 'Your current game will be lost.',
  continuePlaying: 'Continue playing',
  exitToHome: 'Exit to home',
} as const

export const HOME_TEXT = {
  eyebrow: 'A climate resilience game',
  titleFirst: 'JUSTSAFE',
  titleSecond: 'Trivia',
  intro: 'Answer climate questions, learn how to stay safe, and build your Resilience Kit.',
  // Phones and tablets (mobile review, 2026-11-24): the same idea in one short line.
  introShort: 'Answer, learn and build your Resilience Kit.',
  stepsLabel: 'How it works',
  steps: ['Answer questions', 'Learn from feedback', 'Build your Resilience Kit'],
  singlePlayer: 'Single Player',
  multiplayer: 'Multiplayer',
  // The Welcome screen's header: the logo's name and its links.
  logoAlt: 'JUSTSAFE',
  informationLabel: 'Information',
  privacy: 'Privacy',
} as const

// Home's player summary (components/home/PlayerSummary): who is playing (the way into
// the Profile), the Profile's statistics and the last game (account/homeSummary.ts).
export const PLAYER_SUMMARY_TEXT = {
  guestName: 'Guest',
  // The heading of who is playing, on large screens (beside "Your statistics").
  playingAs: 'Playing as',
  unavailableStatus: 'Accounts are not available right now',
  emailNotVerified: 'Email not verified',
  // Under a signed-in player's name on Home (their account's state, secondary).
  signedIn: 'Signed in',
  // Said before the name (the name and status are the visible label).
  openProfile: 'Open profile:',
  loading: 'Loading…',
  // "22 played · 21 won" (the Profile's Games played, Games won).
  played: 'played',
  won: 'won',
  lastGame: 'Last game',
  noGames: 'No games yet. Choose a way to play to start.',
} as const

export const MULTIPLAYER_TEXT = {
  title: 'Multiplayer',
  oneDevice: 'One device',
  oneDeviceHint: '2–4 players take turns on this device.',
  multipleDevices: 'Multiple devices',
  multipleDevicesHint: '2–4 players, each on their own phone, tablet or computer.',
  createRoom: 'Create a room',
  joinRoom: 'Join a room',
} as const

// A new version of the app is ready (src/pwa/): offered outside games only.
export const UPDATE_TEXT = {
  ready: 'A new version is available.',
  update: 'Update',
  later: 'Later',
} as const
