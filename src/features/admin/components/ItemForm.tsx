import { useId, useState, type SubmitEvent } from 'react'
import type { ListFields, ListName } from '@/features/portfolio/types'
import { LIST_CONFIG, validate } from '../editor/fields'
import { ImageField } from './ImageField'
import { MarkdownField } from './MarkdownField'

interface ItemFormProps<N extends ListName> {
  name: N
  initial: ListFields[N]
  submitLabel: string
  onSubmit: (values: ListFields[N]) => Promise<void>
  onCancel: () => void
}

export function ItemForm<N extends ListName>({
  name,
  initial,
  submitLabel,
  onSubmit,
  onCancel,
}: ItemFormProps<N>) {
  const baseId = useId()
  const [values, setValues] = useState<Record<string, unknown>>(
    initial as unknown as Record<string, unknown>,
  )
  const [error, setError] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)
  const fields = LIST_CONFIG[name].fields

  const set = (key: string, value: unknown) => {
    setValues((prev) => ({ ...prev, [key]: value }))
  }

  async function handleSubmit(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault()
    const typed = values as unknown as ListFields[N]
    const invalid = validate(name, typed)
    if (invalid) {
      setError(invalid)
      return
    }
    setBusy(true)
    setError(null)
    try {
      await onSubmit(typed)
    } catch {
      setError('No se ha podido guardar. Revisa los campos e inténtalo de nuevo.')
      setBusy(false)
    }
  }

  return (
    <form className="item-form" onSubmit={(e) => void handleSubmit(e)} noValidate>
      {fields.map((field) => {
        const id = `${baseId}-${field.key}`
        const v = values[field.key]
        const helpId = field.help ? `${id}-help` : undefined
        const help = field.help && (
          <p id={helpId} className="field__help">
            {field.help}
          </p>
        )

        switch (field.type) {
          case 'checkbox':
            return (
              <div key={field.key} className="field">
                <label className="switch">
                  <input
                    type="checkbox"
                    checked={v === true}
                    aria-describedby={helpId}
                    onChange={(e) => {
                      set(field.key, e.target.checked)
                    }}
                  />
                  {field.label}
                </label>
                {help}
              </div>
            )
          case 'select':
            return (
              <div key={field.key} className="field">
                <label htmlFor={id}>{field.label}</label>
                <select
                  id={id}
                  value={typeof v === 'string' ? v : ''}
                  onChange={(e) => {
                    set(field.key, e.target.value)
                  }}
                >
                  {field.options?.map((o) => (
                    <option key={o.value} value={o.value}>
                      {o.label}
                    </option>
                  ))}
                </select>
              </div>
            )
          case 'month':
            return (
              <div key={field.key} className="field">
                <label htmlFor={id}>{field.label}</label>
                <input
                  id={id}
                  type="month"
                  value={typeof v === 'string' ? v : ''}
                  onChange={(e) => {
                    set(field.key, e.target.value)
                  }}
                />
              </div>
            )
          case 'monthOrCurrent': {
            const current = v === null
            return (
              <div key={field.key} className="field">
                <label htmlFor={id}>{field.label}</label>
                <input
                  id={id}
                  type="month"
                  disabled={current}
                  value={typeof v === 'string' ? v : ''}
                  onChange={(e) => {
                    set(field.key, e.target.value)
                  }}
                />
                <label className="switch">
                  <input
                    type="checkbox"
                    checked={current}
                    onChange={(e) => {
                      set(field.key, e.target.checked ? null : '')
                    }}
                  />
                  Actualidad
                </label>
              </div>
            )
          }
          case 'lines':
            return (
              <div key={field.key} className="field">
                <label htmlFor={id}>{field.label}</label>
                <textarea
                  id={id}
                  rows={5}
                  aria-describedby={helpId}
                  value={Array.isArray(v) ? v.join('\n') : ''}
                  onChange={(e) => {
                    set(
                      field.key,
                      e.target.value.split('\n').map((l) => l.trimStart()),
                    )
                  }}
                  onBlur={(e) => {
                    set(
                      field.key,
                      e.target.value
                        .split('\n')
                        .map((l) => l.trim())
                        .filter(Boolean),
                    )
                  }}
                />
                {help}
              </div>
            )
          case 'csv':
            return (
              <div key={field.key} className="field">
                <label htmlFor={id}>{field.label}</label>
                <input
                  id={id}
                  aria-describedby={helpId}
                  defaultValue={Array.isArray(v) ? v.join(', ') : ''}
                  onChange={(e) => {
                    set(
                      field.key,
                      e.target.value
                        .split(',')
                        .map((t) => t.trim())
                        .filter(Boolean)
                        .slice(0, 20),
                    )
                  }}
                />
                {help}
              </div>
            )
          case 'image':
            return (
              <ImageField
                key={field.key}
                label={field.label}
                value={typeof v === 'string' ? v : ''}
                onChange={(url) => {
                  set(field.key, url)
                }}
              />
            )
          case 'markdown':
            return (
              <MarkdownField
                key={field.key}
                label={field.label}
                max={field.max ?? 5000}
                value={typeof v === 'string' ? v : ''}
                onChange={(text) => {
                  set(field.key, text)
                }}
              />
            )
          case 'textarea':
            return (
              <div key={field.key} className="field">
                <label htmlFor={id}>{field.label}</label>
                <textarea
                  id={id}
                  rows={4}
                  maxLength={field.max}
                  value={typeof v === 'string' ? v : ''}
                  onChange={(e) => {
                    set(field.key, e.target.value)
                  }}
                />
              </div>
            )
          default:
            return (
              <div key={field.key} className="field">
                <label htmlFor={id}>
                  {field.label}
                  {field.required && <span aria-hidden="true"> *</span>}
                </label>
                <input
                  id={id}
                  type={field.type === 'url' ? 'url' : 'text'}
                  required={field.required}
                  maxLength={field.max}
                  value={typeof v === 'string' ? v : ''}
                  onChange={(e) => {
                    set(field.key, e.target.value)
                  }}
                />
              </div>
            )
        }
      })}

      {error && (
        <p role="alert" className="form-error">
          {error}
        </p>
      )}
      <div className="item-form__actions">
        <button type="submit" className="button button--primary" disabled={busy}>
          {busy ? 'Guardando…' : submitLabel}
        </button>
        <button type="button" className="button" onClick={onCancel} disabled={busy}>
          Cancelar
        </button>
      </div>
    </form>
  )
}
