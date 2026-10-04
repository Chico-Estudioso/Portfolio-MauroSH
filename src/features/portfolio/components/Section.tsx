import type { ReactNode } from 'react'
import { useEditMode, type EditTarget } from '../editContext'

interface SectionProps {
  id: string
  title: string
  editTarget?: EditTarget
  /** Sección oculta en ajustes (solo se ve en modo edición) */
  hidden?: boolean
  children: ReactNode
}

export function Section({ id, title, editTarget, hidden = false, children }: SectionProps) {
  const { editing, open } = useEditMode()
  const headingId = `${id}-titulo`

  return (
    <section
      id={id}
      className={hidden ? 'pf-section pf-section--hidden' : 'pf-section'}
      aria-labelledby={headingId}
    >
      <div className="pf-section__header">
        <h2 id={headingId}>{title}</h2>
        {hidden && <span className="hidden-badge">Sección oculta</span>}
        {editing && editTarget && (
          <button
            type="button"
            className="edit-button"
            onClick={() => {
              open(editTarget)
            }}
          >
            <span aria-hidden="true">✏️</span> Editar {title.toLowerCase()}
          </button>
        )}
      </div>
      {children}
    </section>
  )
}

/** Marca de "oculto" para elementos que solo ve el admin en modo edición */
export function HiddenBadge({ visible }: { visible: boolean }) {
  return visible ? null : <span className="hidden-badge">Oculto</span>
}
