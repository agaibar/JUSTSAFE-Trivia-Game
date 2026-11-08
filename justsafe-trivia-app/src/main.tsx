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

// Game sounds may only start after the first press or key (browsers' autoplay rule).
unlockSoundsOnInteraction()

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    {ConnectionCheck ? (
      <Suspense>
        <ConnectionCheck />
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
