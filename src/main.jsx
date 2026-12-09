import { StrictMode, useEffect, useState } from 'react'
import { createRoot } from 'react-dom/client'
import { registerSW } from 'virtual:pwa-register'
import './index.css'
import App from './App.jsx'

// Las actualizaciones se descargan en segundo plano, pero nunca interrumpen
// una navegación. La nueva versión queda esperando la decisión del usuario.
const CHUNK_RELOAD_KEY = 'lna-chunk-reload-at'
let updateSW = () => Promise.resolve()
let updatePending = false

const notifyUpdateAvailable = () => {
  updatePending = true
  window.dispatchEvent(new Event('lna:update-available'))
}

window.addEventListener('vite:preloadError', (event) => {
  // Un chunk antiguo puede dejar de estar disponible tras un despliegue.
  // Evitar la recarga automática: ofrecer actualizar cuando el usuario quiera.
  event.preventDefault()
  let previous = 0
  try {
    previous = Number(sessionStorage.getItem(CHUNK_RELOAD_KEY) || 0)
  } catch {
    // El aviso sigue funcionando aunque el almacenamiento esté bloqueado.
  }
  if (Date.now() - previous < 15000) {
    console.error('Falló la carga de un módulo después de reintentar:', event.payload)
    return
  }
  try {
    sessionStorage.setItem(CHUNK_RELOAD_KEY, String(Date.now()))
  } catch {
    // No dependemos del almacenamiento para mostrar el aviso.
  }
  notifyUpdateAvailable()
})

function AppUpdateNotice() {
  const [visible, setVisible] = useState(updatePending)

  useEffect(() => {
    const showNotice = () => setVisible(true)
    window.addEventListener('lna:update-available', showNotice)
    return () => window.removeEventListener('lna:update-available', showNotice)
  }, [])

  if (!visible) return null

  return (
    <aside
      role="status"
      aria-live="polite"
      style={{
        position: 'fixed',
        zIndex: 100000,
        left: 12,
        right: 12,
        bottom: 'calc(env(safe-area-inset-bottom, 0px) + 16px)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
        gap: 12,
        padding: '12px 14px',
        border: '1px solid rgba(255,140,32,.65)',
        borderRadius: 14,
        background: 'rgba(12,24,37,.97)',
        boxShadow: '0 8px 28px rgba(0,0,0,.42)',
        color: '#fff',
        fontSize: 13,
      }}
    >
      <span style={{ minWidth: 0, lineHeight: 1.35 }}>
        <strong style={{ display: 'block', color: '#ff9a35' }}>Nueva versión disponible</strong>
        Podés seguir usando LNA y actualizar cuando quieras.
      </span>
      <button
        type="button"
        onClick={() => {
          setVisible(false)
          void updateSW(true)
        }}
        style={{
          flexShrink: 0,
          border: 0,
          borderRadius: 9,
          padding: '10px 13px',
          background: '#ff8c20',
          color: '#101820',
          fontWeight: 800,
          fontSize: 12,
        }}
      >
        Actualizar
      </button>
      <button
        type="button"
        aria-label="Cerrar aviso"
        onClick={() => setVisible(false)}
        style={{
          flexShrink: 0,
          border: 0,
          padding: 4,
          background: 'transparent',
          color: '#aebdca',
          fontSize: 18,
          lineHeight: 1,
        }}
      >
        ×
      </button>
    </aside>
  )
}

updateSW = registerSW({
  immediate: true,
  onNeedRefresh() {
    // El service worker nuevo queda instalado y esperando; no hacer skipWaiting
    // ni recargar hasta que el usuario toque "Actualizar".
    notifyUpdateAvailable()
  },
  onRegisteredSW(_swUrl, registration) {
    if (!registration) return

    let checking = false
    const checkForUpdates = async () => {
      if (checking || !navigator.onLine) return
      checking = true
      try {
        // Comprobar y descargar en segundo plano. No activa ni recarga la app.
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
    <>
      <App />
      <AppUpdateNotice />
    </>
  </StrictMode>,
)
