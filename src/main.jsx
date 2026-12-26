import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { registerSW } from 'virtual:pwa-register'
import './index.css'
import App from './App.jsx'

const root = createRoot(document.getElementById('root'))
let appRendered = false
let appMounted = false
let updateActivationStarted = false
let currentRegistration = null

function mountApp() {
  if (appMounted) return
  appMounted = true
  root.render(
    <StrictMode>
      <App />
    </StrictMode>,
  )
}

function openApp() {
  if (appRendered) return
  appRendered = true
  mountApp()
  document.getElementById('lna-startup')?.remove()
}

function handleStartupError(error) {
  console.warn('LNA continúa con la versión disponible:', error)
  openApp()
}

async function activateWaitingVersion(updateSW, registration) {
  // Una versión nueva solo se activa durante el arranque. Una vez visible la app,
  // queda esperando a la próxima apertura para no provocar una recarga en navegación.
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

function waitForInstallingWorker(registration, timeoutMs = 15000) {
  const worker = registration?.installing
  if (!worker || ["installed", "activated", "redundant"].includes(worker.state)) {
    return Promise.resolve()
  }

  return new Promise(resolve => {
    let finished = false
    const finish = () => {
      if (finished) return
      finished = true
      clearTimeout(timeout)
      worker.removeEventListener("statechange", onStateChange)
      resolve()
    }
    const onStateChange = () => {
      if (["installed", "activated", "redundant"].includes(worker.state)) finish()
    }
    const timeout = window.setTimeout(finish, timeoutMs)
    worker.addEventListener("statechange", onStateChange)
    onStateChange()
  })
}

// Montar React mientras se comprueba el Service Worker, pero mantener la pantalla
// de apertura por encima. Así se preparan componentes y datos en paralelo; la
// interfaz solo queda visible cuando termina el chequeo y se activa la versión pendiente.
mountApp()

// No liberar la interfaz por un temporizador: el chequeo del Service Worker
// puede tardar más que el timeout y terminar mostrando una versión vieja antes
// de activar la nueva. Abrimos únicamente al completar el chequeo o ante error.
if ('serviceWorker' in navigator) {
  let updateSW = () => Promise.resolve()

  updateSW = registerSW({
    immediate: true,
    onNeedRefresh() {
      // Si la app ya está en uso, no activar ni recargar: se aplicará al próximo inicio.
      if (!appRendered) void activateWaitingVersion(updateSW, currentRegistration)
    },
    onRegisteredSW: async (_swUrl, registration) => {
      currentRegistration = registration
      try {
        if (registration && navigator.onLine) {
          await registration.update()
          // update() puede resolver mientras el nuevo worker todavía se instala.
          // Esperar su estado final antes de mostrar la interfaz evita arrancar con código viejo.
          await waitForInstallingWorker(registration)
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
