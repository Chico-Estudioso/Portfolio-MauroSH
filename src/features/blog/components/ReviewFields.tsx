import { useId } from 'react'
import { LIMITS, PROGRESS, PROGRESS_LABEL, type Progress, type ReviewInfo } from '../types'

/** Datos de una ficha de estantería: nota, estado, plataforma y post relacionado */
export function ReviewFields({
  value,
  onChange,
}: {
  value: ReviewInfo
  onChange: (value: ReviewInfo) => void
}) {
  const id = useId()
  const set = <K extends keyof ReviewInfo>(key: K, v: ReviewInfo[K]) => {
    onChange({ ...value, [key]: v })
  }

  return (
    <fieldset className="editor__review">
      <legend>Ficha</legend>
      <div className="editor__row">
        <div className="field">
          <label htmlFor={`${id}-rating`}>Nota (1 a 10)</label>
          <input
            id={`${id}-rating`}
            type="number"
            min={1}
            max={10}
            step={1}
            value={value.rating}
            onChange={(e) => {
              set('rating', Math.min(10, Math.max(1, Math.round(Number(e.target.value) || 1))))
            }}
          />
        </div>
        <div className="field">
          <label htmlFor={`${id}-progress`}>Progreso</label>
          <select
            id={`${id}-progress`}
            value={value.progress}
            onChange={(e) => {
              set('progress', e.target.value as Progress)
            }}
          >
            {PROGRESS.map((p) => (
              <option key={p} value={p}>
                {PROGRESS_LABEL[p]}
              </option>
            ))}
          </select>
        </div>
        <div className="field">
          <label htmlFor={`${id}-platform`}>Plataforma o temporada</label>
          <input
            id={`${id}-platform`}
            maxLength={LIMITS.platform}
            placeholder="Switch, PC, temporada 2…"
            value={value.platform}
            onChange={(e) => {
              set('platform', e.target.value)
            }}
          />
        </div>
        <div className="field">
          <label htmlFor={`${id}-related`}>Post relacionado (slug, opcional)</label>
          <input
            id={`${id}-related`}
            maxLength={100}
            placeholder="mi-opinion-larga"
            value={value.relatedSlug ?? ''}
            onChange={(e) => {
              set('relatedSlug', e.target.value || null)
            }}
          />
        </div>
      </div>
    </fieldset>
  )
}
