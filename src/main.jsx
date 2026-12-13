import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { registerSW } from 'virtual:pwa-register'
import './index.css'
import App from './App.jsx'

const root = createRoot(document.getElementById('root'))
let appRendered = false
let startupPending = true
let updateStarted = false
let updateSW = () => Promise.resolve()

function openApp() {
  if (appRendered) return
  appRendered = true
  startupPending = false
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

function applyUpdateAtStartup() {
  if (!startupPending || updateStarted) return
  updateStarted = true
  window.clearTimeout(startupFallback)
  // La recarga ocurre únicamente mientras sigue visible la pantalla inicial.
  void updateSW(true).catch(handleStartupError)
}

function waitForInstallingWorker(registration) {
  const worker = registration.installing
  if (!worker) return Promise.resolve()

  return new Promise(resolve => {
    const finish = () => {
      if (worker.state === 'installed' || worker.state === 'activated' || worker.state === 'redundant') {
        worker.removeEventListener('statechange', finish)
        resolve()
      }
    }
    worker.addEventListener('statechange', finish)
    finish()
  })
}

// No bloquear el inicio más de 5 segundos. Si el nuevo SW todavía se está
// descargando/instalando, abrir la versión actual y dejar la nueva esperando
// para activarla en la próxima apertura. Nunca recargar durante la navegación.
const startupFallback = window.setTimeout(() => {
  // Los 5 segundos son el plazo para detectar novedades, no para cancelar
  // una actualización que ya comenzó: abrir la versión anterior ocultaría datos nuevos.
  if (!updateStarted) openApp()
}, 5000)

if ('serviceWorker' in navigator) {
  updateSW = registerSW({
    immediate: true,
    onNeedRefresh() {
      // Con registerType:prompt, una versión detectada durante la navegación
      // queda esperando. Solo se activa si todavía estamos en la apertura inicial.
      applyUpdateAtStartup()
    },
    onRegisteredSW: async (_swUrl, registration) => {
      if (!registration || !navigator.onLine) {
        openApp()
        return
      }

      try {
        await registration.update()
        if (registration.waiting) {
          applyUpdateAtStartup()
          return
        }

        await waitForInstallingWorker(registration)
        if (registration.waiting) {
          applyUpdateAtStartup()
          return
        }
      } catch (error) {
        handleStartupError(error)
        return
      }

      // Si no apareció una versión nueva, mostrar la app actual sin más espera.
      if (!updateStarted) openApp()
    },
    onRegisterError: handleStartupError,
  })
} else {
  openApp()
}
