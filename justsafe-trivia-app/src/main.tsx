import { lazy, StrictMode, Suspense } from 'react'
import { createRoot } from 'react-dom/client'
import AccessibilityProvider from './accessibility/AccessibilityProvider.tsx'
import AccountProvider from './account/AccountProvider.tsx'
import './index.css'
import App from './App.tsx'
import { unlockSoundsOnInteraction } from './audio/sounds.ts'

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

const DevPage = ConnectionCheck ?? SoundLab

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    {DevPage ? (
      <Suspense>
        <DevPage />
      </Suspense>
    ) : (
      <AccessibilityProvider>
        <AccountProvider>
          <App />
        </AccountProvider>
      </AccessibilityProvider>
    )}
  </StrictMode>,
)
