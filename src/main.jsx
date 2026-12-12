import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { registerSW } from 'virtual:pwa-register'
import './index.css'
import App from './App.jsx'

const root = createRoot(document.getElementById('root'))
let appRendered = false
let updateSW = () => Promise.resolve()

function openApp() {
  if (appRendered) return
  appRendered = true
  window.clearTimeout(startupFallback)
  root.render(
    <StrictMode>
      <App />
    </StrictMode>,
  )
  document.getElementById('lna-startup')?.remove()
}

function handleStartupError(error) {
  console.warn('LNA continúa con la versión disponible:', error)
  openApp()
}

// Nunca dejar la pantalla de apertura bloqueada: si no hay conexión o el
// servidor tarda, se abre la última versión disponible en caché.
const startupFallback = window.setTimeout(openApp, 6000)

if ('serviceWorker' in navigator) {
  updateSW = registerSW({
    immediate: true,
    onRegisteredSW: async (_swUrl, registration) => {
      if (!registration || !navigator.onLine) {
        openApp()
        return
      }

      try {
        // Buscar una versión nueva en cada apertura. Con registerType:autoUpdate,
        // el SW actualizado se activa y la PWA se recarga automáticamente.
        await registration.update()
      } catch (error) {
        handleStartupError(error)
        return
      }

      openApp()
    },
    onRegisterError: handleStartupError,
  })
} else {
  openApp()
}
