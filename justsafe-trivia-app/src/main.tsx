import { lazy, StrictMode, Suspense } from 'react'
import { createRoot } from 'react-dom/client'
import AccessibilityProvider from './accessibility/AccessibilityProvider.tsx'
import AccountProvider from './account/AccountProvider.tsx'
import './index.css'
import App from './App.tsx'
import { unlockSoundsOnInteraction } from './audio/sounds.ts'
import { applyDocumentLanguage, DEFAULT_LOCALE } from './i18n/locale.ts'
import { registerServiceWorker } from './pwa/serviceWorker.ts'

// Development only: /connection-check tests this device's access to the app, the API and
// the realtime channel (local-network testing). Removed from production builds.
const ConnectionCheck =
  import.meta.env.DEV && window.location.pathname === '/connection-check'
    ? lazy(() => import('./components/dev/ConnectionCheck.tsx'))
    : null

// Development only: /sound-lab compares the generated sound variants; the game then uses
// the ones last tried in this browser. Removed from production builds.
const SoundLab =
  import.meta.env.DEV && window.location.pathname === '/sound-lab'
    ? lazy(() => import('./components/dev/SoundLab.tsx'))
    : null
if (import.meta.env.DEV) void import('./components/dev/soundLabStore.ts').then((lab) => lab.applyStoredVariants())

// Game sounds may only start after the first press or key (browsers' autoplay rule).
unlockSoundsOnInteraction()

// The interface's language (only English for now: src/i18n/locale.ts).
applyDocumentLanguage(DEFAULT_LOCALE)

// The installable app's service worker (production builds only: src/pwa/serviceWorker.ts).
void registerServiceWorker()

// The Privacy Notice on a page of its own (/privacy), for a direct link (account creation
// shows it inside the app). Under the app's base path (BASE_PATH, e.g. /justsafe/privacy).
const PrivacyNoticePage =
  window.location.pathname === `${import.meta.env.BASE_URL}privacy`
    ? lazy(() => import('./components/info/PrivacyNoticePage.tsx'))
    : null

const DevPage = ConnectionCheck ?? SoundLab

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    {DevPage ? (
      <Suspense>
        <DevPage />
      </Suspense>
    ) : PrivacyNoticePage ? (
      <AccessibilityProvider>
        <Suspense>
          <PrivacyNoticePage />
        </Suspense>
      </AccessibilityProvider>
    ) : (
      <AccessibilityProvider>
        <AccountProvider>
          <App />
        </AccountProvider>
      </AccessibilityProvider>
    )}
  </StrictMode>,
)
