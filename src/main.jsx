import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { registerSW } from 'virtual:pwa-register'
import './index.css'
// Estilos críticos de los paneles LIVE: cargarlos desde el entrypoint evita
// que una precarga CSS de un chunk lazy deje el popup con HTML sin estilos.
import './components/LiveStartingFive.css'
import './components/LivePlayerStats.css'
import './components/LiveTeamStats.css'
import './components/LiveMatchInfo.css'
import App from './App.jsx'

// Recuperación ante despliegues donde el HTML y los chunks CSS/JS quedan
// temporalmente desincronizados (vite:preloadError). Reintentar una sola vez
// por ventana corta evita dejar la PWA bloqueada por un asset con hash viejo.
const PRELOAD_RECOVERY_KEY = 'lna-vite-preload-recovery'
window.addEventListener('vite:preloadError', (event) => {
  event.preventDefault()
  const lastAttempt = Number(sessionStorage.getItem(PRELOAD_RECOVERY_KEY) || 0)
  const now = Date.now()
  if (now - lastAttempt > 30000) {
    sessionStorage.setItem(PRELOAD_RECOVERY_KEY, String(now))
    window.location.reload()
    return
  }
  console.error('LNA: no se pudo recuperar un recurso de la versión actual.', event.payload)
})

const root = createRoot(document.getElementById('root'))

root.render(
  <StrictMode>
    <App />
  </StrictMode>,
)

// LNA abre directamente. Las versiones nuevas se descargan en segundo plano
// y se activan automáticamente cuando están listas; luego se recarga una vez.
if ('serviceWorker' in navigator) {
  const updateSW = registerSW({
    immediate: true,
    onRegisteredSW: (_swUrl, registration) => {
      if (!registration || !navigator.onLine) return

      void registration.update().catch(error => {
        console.warn('LNA: no se pudo comprobar si hay actualizaciones:', error)
      })
    },
    onNeedRefresh() {
      console.info('LNA: nueva versión lista; aplicando actualización.')
      void updateSW(true)
    },
    onRegisterError(error) {
      console.warn('LNA continúa con la versión disponible:', error)
    },
  })
}
