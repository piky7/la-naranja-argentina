import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { registerSW } from 'virtual:pwa-register'
import './index.css'
import App from './App.jsx'

const root = createRoot(document.getElementById('root'))

root.render(
  <StrictMode>
    <App />
  </StrictMode>,
)

// La interfaz no depende del Service Worker: la PWA abre con la versión disponible.
// Las actualizaciones se descargan en segundo plano y el worker nuevo queda esperando
// a que se cierre la sesión actual; así no se recarga ni se interrumpe la navegación.
document.getElementById('lna-startup')?.remove()

if ('serviceWorker' in navigator) {
  registerSW({
    immediate: true,
    onRegisteredSW: (_swUrl, registration) => {
      if (!registration || !navigator.onLine) return

      // Comprobar y descargar una versión nueva sin bloquear la apertura.
      // No forzar skipWaiting: el worker pendiente se activará cuando no queden
      // clientes usando la versión actual.
      void registration.update().catch(error => {
        console.warn('LNA: no se pudo comprobar si hay actualizaciones:', error)
      })
    },
    onNeedRefresh() {
      // Hay una versión nueva descargada. Se aplicará al cerrar la app,
      // evitando recargas inesperadas mientras el usuario está navegando.
      console.info('LNA: actualización lista para la próxima apertura.')
    },
    onRegisterError(error) {
      // Un fallo del Service Worker nunca debe impedir usar la aplicación.
      console.warn('LNA continúa con la versión disponible:', error)
    },
  })
}
