/**
 * Marca de «puzzle resuelto» en esta pestaña. Solo abre la pantalla de registro:
 * NO da acceso a nada (eso lo deciden las reglas y la aprobación del admin).
 */
const KEY = 'msh-o8'

export function openGate(): void {
  try {
    sessionStorage.setItem(KEY, '∞')
  } catch {
    // Sin almacenamiento: la pantalla de entrada no se podrá abrir en esta pestaña
  }
}

export function isGateOpen(): boolean {
  try {
    return sessionStorage.getItem(KEY) === '∞'
  } catch {
    return false
  }
}
