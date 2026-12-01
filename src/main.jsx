import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { registerSW } from 'virtual:pwa-register'
import './index.css'
import App from './App.jsx'

// Recuperar automáticamente cuando una PWA conserva HTML antiguo que apunta
// a chunks eliminados por un despliegue nuevo. Evita bucles de recarga.
const CHUNK_RELOAD_KEY = 'lna-chunk-reload-at'
window.addEventListener('vite:preloadError', (event) => {
  event.preventDefault()
  const now = Date.now()
  let previous = 0
  try {
    previous = Number(sessionStorage.getItem(CHUNK_RELOAD_KEY) || 0)
  } catch {
    // Si el almacenamiento está bloqueado, se intenta una recarga igualmente.
  }
  if (now - previous < 15000) {
    console.error('Falló la carga de un módulo después de reintentar:', event.payload)
    return
  }
  try {
    sessionStorage.setItem(CHUNK_RELOAD_KEY, String(now))
  } catch {
    // La recarga sigue siendo útil aunque no se pueda guardar el límite.
  }
  window.location.reload()
})

// La PWA comprueba nuevas versiones al iniciarse y al volver al primer plano.
// Si hay un popup o una planilla LAB abriéndose, espera a que termine antes de recargar.
let updateSW = () => Promise.resolve()
let updatePending = false
let updateObserver = null

const hasBlockingOverlay = () => Boolean(document.querySelector(
  'body.lna-stats-loading, [role="dialog"], [aria-modal="true"], .match-modal-overlay, .home-modal-overlay, .lab-match-opening'
))

const applyUpdateWhenSafe = () => {
  if (!updatePending || hasBlockingOverlay()) return
  updatePending = false
  updateObserver?.disconnect()
  updateObserver = null
  void updateSW(true)
}

updateSW = registerSW({
  immediate: true,
  onNeedRefresh() {
    updatePending = true
    if (hasBlockingOverlay()) {
      updateObserver = new MutationObserver(applyUpdateWhenSafe)
      updateObserver.observe(document.body, {
        childList: true,
        subtree: true,
        attributes: true,
        attributeFilter: ['class', 'role', 'aria-modal'],
      })
      return
    }
    applyUpdateWhenSafe()
  },
  onRegisteredSW(_swUrl, registration) {
    if (!registration) return

    let checking = false
    const checkForUpdates = async () => {
      if (checking || !navigator.onLine) return
      checking = true
      try {
        await registration.update()
      } catch (error) {
        console.warn('No se pudo comprobar la actualización de LNA:', error)
      } finally {
        checking = false
      }
    }

    void checkForUpdates()
    window.addEventListener('focus', checkForUpdates)
    window.addEventListener('online', checkForUpdates)
    document.addEventListener('visibilitychange', () => {
      if (document.visibilityState === 'visible') void checkForUpdates()
    })
  },
})

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <App />
  </StrictMode>,
)
