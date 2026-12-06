import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { Capacitor } from '@capacitor/core'
import App from './App'
import { ProjectProvider } from './state/ProjectContext'
import { AuthProvider } from './auth/AuthContext'
import { PreferencesProvider } from './state/PreferencesContext'
import { syncNativeLocaleOnBoot } from './i18n'
import './index.css'

const root = document.getElementById('root')
if (!root) throw new Error('Root element not found')

function renderApp() {
  createRoot(root!).render(
    <StrictMode>
      <PreferencesProvider>
        <AuthProvider>
          <ProjectProvider>
            <App />
          </ProjectProvider>
        </AuthProvider>
      </PreferencesProvider>
    </StrictMode>,
  )
}

if (Capacitor.isNativePlatform()) {
  const timeout = new Promise<void>((resolve) => window.setTimeout(resolve, 400))
  void Promise.race([syncNativeLocaleOnBoot(), timeout]).then(renderApp)
} else {
  renderApp()
}

if ('serviceWorker' in navigator && import.meta.env.PROD) {
  if (Capacitor.isNativePlatform()) {
    // The native shell already carries the whole app, so it opens with no
    // signal without a worker. A worker kept from an earlier install would
    // go on serving that older build, so any of them are taken away.
    navigator.serviceWorker.getRegistrations().then((registrations) => {
      registrations.forEach((registration) => void registration.unregister())
    })
    caches?.keys?.().then((keys) => keys.forEach((key) => void caches.delete(key)))
  } else {
    // Register the service worker so the app installs and works offline.
    window.addEventListener('load', () => {
      navigator.serviceWorker.register('/sw.js').catch(() => {
        // Offline support is a bonus, never a blocker.
      })
    })

    // A new build brings a new worker. When it takes over, the open page is
    // still running the old build, so it reloads once to pick the new one up.
    const hadController = Boolean(navigator.serviceWorker.controller)
    let reloading = false
    navigator.serviceWorker.addEventListener('controllerchange', () => {
      if (!hadController || reloading) return
      reloading = true
      window.location.reload()
    })
  }
}
