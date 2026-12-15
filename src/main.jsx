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

// La apertura nunca espera a que termine de descargarse o instalarse un SW.
// La versión actual arranca enseguida; la nueva queda preparada en segundo
// plano y se activa cuando el navegador ya no tenga pestañas usando la anterior.
const startupFallback = window.setTimeout(openApp, 1800)

if ('serviceWorker' in navigator) {
  registerSW({
    immediate: true,
    onNeedRefresh() {
      // No activar ni recargar durante el arranque: podría dejar la pantalla
      // "Abriendo LNA" esperando una descarga lenta. El SW nuevo queda en espera.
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

