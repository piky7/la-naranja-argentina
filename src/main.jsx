import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { registerSW } from 'virtual:pwa-register'
import './index.css'
import App from './App.jsx'
import { loadHomeSnapshot } from './utils/homeSnapshot.js'
import { warmLabBoxscoreIndex } from './utils/labData.js'

const root = createRoot(document.getElementById('root'))
let appRendered = false
let startupPromise = null
let updateActivationStarted = false
let currentRegistration = null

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

// Antes de mostrar la interfaz, comprobar los datos de portada publicados.
// loadHomeSnapshot conserva y devuelve el último snapshot local si la red falla.
function openAppWhenReady() {
  if (startupPromise) return startupPromise
  startupPromise = (async () => {
    try {
      await Promise.allSettled([loadHomeSnapshot(), warmLabBoxscoreIndex()])
    } catch (error) {
      console.warn('LNA abre con los últimos datos disponibles:', error)
    }
    openApp()
  })()
  return startupPromise
}

function handleStartupError(error) {
  console.warn('LNA continúa con la versión disponible:', error)
  void openAppWhenReady()
}

async function activateWaitingVersion(updateSW, registration) {
  if (appRendered || updateActivationStarted || !registration?.waiting) return false
  updateActivationStarted = true
  try {
    await updateSW(true)
    return true
  } catch (error) {
    updateActivationStarted = false
    handleStartupError(error)
    return false
  }
}

// Las versiones nuevas se activan durante el arranque. Si terminan de instalarse
// cuando la persona ya está usando LNA, quedan esperando al próximo inicio para
// evitar mezclar chunks de dos versiones o provocar una recarga inesperada.
if ('serviceWorker' in navigator) {
  let updateSW = () => Promise.resolve()

  updateSW = registerSW({
    immediate: true,
    onNeedRefresh() {
      if (!appRendered) {
        void activateWaitingVersion(updateSW, currentRegistration)
      }
    },
    onRegisteredSW: async (_swUrl, registration) => {
      currentRegistration = registration
      try {
        if (registration && navigator.onLine) {
          await registration.update()
          if (registration.waiting && !appRendered) {
            await activateWaitingVersion(updateSW, registration)
          }
        }
        await openAppWhenReady()
      } catch (error) {
        handleStartupError(error)
      }
    },
    onRegisterError: handleStartupError,
  })
} else {
  void openAppWhenReady()
}
