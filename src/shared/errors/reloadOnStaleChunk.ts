const KEY = 'msh-recarga'
/** No recargar más de una vez en este plazo (evita bucles si el fallo es otro) */
const WINDOW_MS = 30_000

/**
 * Tras un despliegue, una pestaña abierta (o un HTML en caché) puede pedir trozos de la
 * versión anterior que ya no existen. Vite avisa con `vite:preloadError`: recargamos una vez
 * para coger la versión nueva.
 */
export function reloadOnStaleChunk(): void {
  window.addEventListener('vite:preloadError', (event) => {
    let last = 0
    try {
      last = Number(sessionStorage.getItem(KEY) ?? 0)
    } catch {
      // Sin almacenamiento: recargamos igual, como mucho una vez por carga
    }
    if (Date.now() - last < WINDOW_MS) return
    event.preventDefault()
    try {
      sessionStorage.setItem(KEY, String(Date.now()))
    } catch {
      // Ídem
    }
    window.location.reload()
  })
}
