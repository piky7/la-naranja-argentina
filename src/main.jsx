import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { registerSW } from 'virtual:pwa-register'
import './index.css'
import App from './App.jsx'

// Las versiones nuevas se descargan y activan automáticamente.
// El Service Worker controla el momento de recarga para no pedir intervención.
let updateSW = () => Promise.resolve()
const CHUNK_RELOAD_KEY = 'lna-chunk-reload-at'

window.addEventListener('vite:preloadError', (event) => {
  // Si un despliegue retiró un chunk que la versión abierta todavía necesita,
  // activar la actualización automáticamente, con protección contra bucles.
  event.preventDefault()
  let previous = 0
  try {
    previous = Number(sessionStorage.getItem(CHUNK_RELOAD_KEY) || 0)
  } catch {
    // Continuar sin almacenamiento.
  }
  if (Date.now() - previous < 15000) {
    console.error('Falló la carga de un módulo después de actualizar:', event.payload)
    return
  }
  try {
    sessionStorage.setItem(CHUNK_RELOAD_KEY, String(Date.now()))
  } catch {
    // La actualización no depende del almacenamiento.
  }
  void updateSW(true)
})

updateSW = registerSW({
  immediate: true,
  onNeedRefresh() {
    // Con registerType:autoUpdate, el nuevo Service Worker se activa solo.
    // Este callback queda como respaldo por si el registro solicita refresh.
    void updateSW(true)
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
