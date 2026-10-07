import { useEffect, useState } from 'react'

/**
 * Único rastro del puzzle antes de empezar: escucha la tecla Ctrl. Al pulsarla (en la home,
 * sin sesión y con ratón) se activa la capa del puzzle, que se descarga en ese momento.
 */
export function useCtrlWatcher(enabled: boolean): boolean {
  const [armed, setArmed] = useState(false)

  useEffect(() => {
    if (!enabled || armed) return
    if (typeof matchMedia === 'function' && !matchMedia('(pointer: fine)').matches) return
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Control') setArmed(true)
    }
    window.addEventListener('keydown', onKey)
    return () => {
      window.removeEventListener('keydown', onKey)
    }
  }, [enabled, armed])

  return enabled && armed
}
