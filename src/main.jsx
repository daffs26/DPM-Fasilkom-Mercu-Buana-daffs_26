// AUDITMAWA - Main application entry point
import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { BrowserRouter } from 'react-router-dom'
import './index.css'
import App from './App.jsx'
import RouteErrorBoundary from '@/components/shared/RouteErrorBoundary'

// Otomatis reload saat deployment baru memperbarui hash chunk file
window.addEventListener('vite:preloadError', (event) => {
  event.preventDefault();
  window.location.reload();
});

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <BrowserRouter>
      <RouteErrorBoundary fallbackHref="/" fallbackLabel="Kembali ke Awal">
        <App />
      </RouteErrorBoundary>
    </BrowserRouter>
  </StrictMode>,
)
