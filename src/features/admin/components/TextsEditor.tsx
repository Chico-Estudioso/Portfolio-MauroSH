import { useId, useState, type SubmitEvent } from 'react'
import { useAuth } from '@/features/auth/useAuth'
import { saveTexts } from '@/features/portfolio/api/portfolio'
import { TEXT_DEFAULTS, TEXT_KEYS, TEXT_LABELS } from '@/features/portfolio/texts'

const MAX_LENGTH = 300

/** Textos sueltos de la web. Vacío = se usa el texto por defecto. */
export function TextsEditor({
  texts,
  onDone,
}: {
  texts: Record<string, string>
  onDone: () => void
}) {
  const { user } = useAuth()
  const baseId = useId()
  const [values, setValues] = useState<Record<string, string>>(() =>
    Object.fromEntries(TEXT_KEYS.map((key) => [key, texts[key] ?? ''])),
  )
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)

  async function handleSubmit(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault()
    if (!user) return
    setBusy(true)
    setError(null)
    // Solo se guardan los textos cambiados; los vacíos vuelven al de por defecto
    const changed = Object.fromEntries(
      Object.entries(values)
        .map(([key, value]) => [key, value.trim()] as const)
        .filter(([, value]) => value !== ''),
    )
    try {
      await saveTexts(changed, user.uid)
      onDone()
    } catch {
      setError('No se han podido guardar los textos.')
      setBusy(false)
    }
  }

  return (
    <form className="item-form" onSubmit={(e) => void handleSubmit(e)} noValidate>
      <p className="field__help">Si dejas un campo vacío se usa el texto por defecto (el gris).</p>
      {TEXT_KEYS.map((key) => (
        <div key={key} className="field">
          <label htmlFor={`${baseId}-${key}`}>{TEXT_LABELS[key]}</label>
          <input
            id={`${baseId}-${key}`}
            type="text"
            maxLength={MAX_LENGTH}
            placeholder={TEXT_DEFAULTS[key] || '(vacío)'}
            value={values[key] ?? ''}
            onChange={(e) => {
              setValues((prev) => ({ ...prev, [key]: e.target.value }))
            }}
          />
        </div>
      ))}
      {error && (
        <p role="alert" className="form-error">
          {error}
        </p>
      )}
      <div className="item-form__actions">
        <button type="submit" className="button button--primary" disabled={busy}>
          {busy ? 'Guardando…' : 'Guardar textos'}
        </button>
        <button type="button" className="button" onClick={onDone} disabled={busy}>
          Cancelar
        </button>
      </div>
    </form>
  )
}
