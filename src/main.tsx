import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { registerSW } from 'virtual:pwa-register'
import App from './App'
import './styles/globals.css'
import './styles/print.css'

const updateSW = registerSW({
  onNeedRefresh() {
    window.dispatchEvent(new CustomEvent('nota:sw-update-available', { detail: { updateSW } }))
  },
  onOfflineReady() {
    window.dispatchEvent(new CustomEvent('nota:sw-offline-ready'))
  },
})

// Request durable IndexedDB storage. Browsers grant silently if the app is
// installed or has high engagement; otherwise this is a harmless no-op.
if (navigator.storage?.persist) {
  void navigator.storage.persist().catch(() => {
    /* ignore — diagnostics page lets the user retry */
  })
}

const rootEl = document.getElementById('root')
if (!rootEl) throw new Error('Missing #root element')

createRoot(rootEl).render(
  <StrictMode>
    <App />
  </StrictMode>,
)
