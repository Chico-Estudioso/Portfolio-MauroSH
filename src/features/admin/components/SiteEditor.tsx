import { useState } from 'react'
import { useAuth } from '@/features/auth/useAuth'
import { saveHiddenSections } from '@/features/portfolio/api/portfolio'
import { SECTIONS, type SectionId, type SiteSettings } from '@/features/portfolio/types'
import { LastEdit } from './LastEdit'

/** Mostrar u ocultar secciones enteras de la home */
export function SiteEditor({ settings }: { settings: SiteSettings }) {
  const { user } = useAuth()
  const [error, setError] = useState<string | null>(null)

  async function toggle(id: SectionId, visible: boolean) {
    if (!user) return
    const hidden = new Set(settings.hiddenSections)
    if (visible) hidden.delete(id)
    else hidden.add(id)
    setError(null)
    try {
      await saveHiddenSections([...hidden], user.uid)
    } catch {
      setError('No se ha podido guardar.')
    }
  }

  return (
    <div className="item-form">
      <LastEdit meta={settings} />
      <fieldset className="field">
        <legend>Secciones visibles en la home</legend>
        {SECTIONS.map((s) => (
          <label key={s.id} className="switch">
            <input
              type="checkbox"
              checked={!settings.hiddenSections.includes(s.id)}
              onChange={(e) => void toggle(s.id, e.target.checked)}
            />
            {s.label}
          </label>
        ))}
      </fieldset>
      {error && (
        <p role="alert" className="form-error">
          {error}
        </p>
      )}
    </div>
  )
}
