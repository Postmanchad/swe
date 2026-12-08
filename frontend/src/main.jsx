import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './index.css'
import App from './App.jsx'
import AuthProvider from './auth/AuthProvider.jsx'
import AuthGate from './auth/AuthGate.jsx'
import PreferencesProvider from './preferences/PreferencesProvider.jsx'
import { applyPreferences, getBrowserStorage, loadPreferences, systemPrefersDark } from './utils/preferences'

// Apply the saved theme before the first render so there is no flash of the wrong colors.
applyPreferences(document.documentElement, loadPreferences(getBrowserStorage()), systemPrefersDark())

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <PreferencesProvider>
      <AuthProvider>
        <AuthGate>
          <App />
        </AuthGate>
      </AuthProvider>
    </PreferencesProvider>
  </StrictMode>,
)
