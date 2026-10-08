import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { App } from '@/app/App'
// Fuentes servidas desde la propia web (sin peticiones a Google Fonts)
import '@fontsource/bangers/latin-400.css'
import '@fontsource-variable/inter/standard.css'
import '@/styles/global.css'
import { reloadOnStaleChunk } from '@/shared/errors/reloadOnStaleChunk'

reloadOnStaleChunk()

const rootElement = document.getElementById('root')
if (!rootElement) throw new Error('No se encontró el elemento #root')

createRoot(rootElement).render(
  <StrictMode>
    <App />
  </StrictMode>,
)
