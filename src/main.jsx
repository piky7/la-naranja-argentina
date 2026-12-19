import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { registerSW } from 'virtual:pwa-register'
import './index.css'
import App from './App.jsx'

const root = createRoot(document.getElementById('root'))
let appRendered = false
let updateActivationStarted = false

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

async function activateWaitingVersion(updateSW, registration) {
  if (updateActivationStarted || !registration?.waiting) return false
  updateActivationStarted = true
  try {
    // No mostrar la versión anterior mientras ya existe una nueva esperando.
    await updateSW(true)
    return true
  } catch (error) {
    updateActivationStarted = false
    handleStartupError(error)
    return false
  }
}

// Mantener "Abriendo LNA" visible mientras se registra el SW y se consulta
// si hay una versión nueva. Solo se muestra la app cuando sabemos que no hay
// una actualización pendiente, o cuando la nueva versión ya tomó el control.
const startupFallback = window.setTimeout(() => {
  if (!updateActivationStarted) openApp()
}, 7000)

if ('serviceWorker' in navigator) {
  let updateSW = () => Promise.resolve()

  updateSW = registerSW({
    immediate: true,
    onNeedRefresh() {
      void activateWaitingVersion(updateSW, navigator.serviceWorker.controller ? { waiting: navigator.serviceWorker.controller } : null)
    },
    onRegisteredSW: async (_swUrl, registration) => {
      try {
        if (registration && navigator.onLine) {
          await registration.update()
          // La actualización puede terminar de instalarse durante update().
          if (registration.waiting) {
            await activateWaitingVersion(updateSW, registration)
            return
          }
        }
        openApp()
      } catch (error) {
        handleStartupError(error)
      }
    },
    onRegisterError: handleStartupError,
  })
} else {
  openApp()
}
