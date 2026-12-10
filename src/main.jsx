import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { registerSW } from 'virtual:pwa-register'
import './index.css'
import App from './App.jsx'

// Las actualizaciones del código se descargan en segundo plano, pero no se
// activan sobre una sesión abierta. El SW nuevo queda esperando a que se cierre
// la versión actual y se aplica en la próxima apertura real de la PWA.
registerSW({
  immediate: true,
  onNeedRefresh() {
    // Intencionalmente no llamar updateSW(): evita recargas durante la navegación.
  },
  onRegisteredSW(_swUrl, registration) {
    if (!registration || !navigator.onLine) return

    // Comprobar una vez al iniciar. Si hay una versión nueva, queda en espera;
    // no comprobar/forzar activación al volver de segundo plano o cambiar de foco.
    void registration.update().catch((error) => {
      console.warn('No se pudo comprobar la actualización de LNA:', error)
    })
  },
})

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <App />
  </StrictMode>,
)
