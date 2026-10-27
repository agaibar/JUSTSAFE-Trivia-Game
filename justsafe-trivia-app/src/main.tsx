import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import AccessibilityProvider from './accessibility/AccessibilityProvider.tsx'
import AccountProvider from './account/AccountProvider.tsx'
import './index.css'
import App from './App.tsx'

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <AccessibilityProvider>
      <AccountProvider>
        <App />
      </AccountProvider>
    </AccessibilityProvider>
  </StrictMode>,
)
