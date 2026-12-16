import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { registerSW } from 'virtual:pwa-register'
import './index.css'
import App from './App.jsx'

const root = createRoot(document.getElementById('root'))
let appRendered = false

function openApp() {
  if (appRendered) return
  appRendered = true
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

// La aplicación abre inmediatamente con la versión disponible. Si durante
// la comprobación aparece una versión nueva, se activa automáticamente:
// el navegador recarga una sola vez y arranca con el bundle actualizado.
const startupFallback = window.setTimeout(openApp, 1800)

if ('serviceWorker' in navigator) {
  let updateSW = () => Promise.resolve()

  updateSW = registerSW({
    immediate: true,
    onNeedRefresh() {
      // Evita que la PWA quede indefinidamente ejecutando un bundle anterior.
      // updateSW(true) activa el SW nuevo y recarga cuando ya está instalado.
      void updateSW(true).catch(handleStartupError)
    },
    onRegisteredSW: (_swUrl, registration) => {
      openApp()
      if (registration && navigator.onLine) {
        void registration.update().catch(handleStartupError)
      }
    },
    onRegisterError: handleStartupError,
  })
} else {
  openApp()
}
