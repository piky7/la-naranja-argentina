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
