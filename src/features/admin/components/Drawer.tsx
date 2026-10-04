import { useEffect, useId, useRef, type ReactNode } from 'react'

interface DrawerProps {
  title: string
  onClose: () => void
  children: ReactNode
}

/**
 * Panel lateral. No es modal: se puede seguir viendo la web detrás (los cambios se ven
 * en tiempo real). Escape cierra y el foco vuelve a donde estaba.
 */
export function Drawer({ title, onClose, children }: DrawerProps) {
  const titleId = useId()
  const ref = useRef<HTMLElement>(null)

  useEffect(() => {
    const previous = document.activeElement instanceof HTMLElement ? document.activeElement : null
    ref.current?.focus()
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose()
    }
    document.addEventListener('keydown', onKey)
    return () => {
      document.removeEventListener('keydown', onKey)
      previous?.focus()
    }
  }, [onClose])

  return (
    <aside ref={ref} className="drawer" role="dialog" aria-labelledby={titleId} tabIndex={-1}>
      <div className="drawer__header">
        <h2 id={titleId}>{title}</h2>
        <button type="button" className="button" onClick={onClose}>
          Cerrar <span className="visually-hidden">panel</span>
        </button>
      </div>
      <div className="drawer__body">{children}</div>
    </aside>
  )
}
