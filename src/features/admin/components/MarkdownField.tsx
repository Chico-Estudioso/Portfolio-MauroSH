import { useId, useState } from 'react'
import { Markdown } from '@/shared/components/Markdown'

interface MarkdownFieldProps {
  label: string
  value: string
  max: number
  onChange: (value: string) => void
}

/** Editor markdown con pestañas Escribir / Vista previa */
export function MarkdownField({ label, value, max, onChange }: MarkdownFieldProps) {
  const id = useId()
  const [tab, setTab] = useState<'write' | 'preview'>('write')

  return (
    <div className="field">
      <div className="field__row">
        <span className="field__label" id={`${id}-label`}>
          {label}
        </span>
        <div className="chip-row" role="group" aria-label={`Modo de ${label}`}>
          <button
            type="button"
            className="chip"
            aria-pressed={tab === 'write'}
            onClick={() => {
              setTab('write')
            }}
          >
            Escribir
          </button>
          <button
            type="button"
            className="chip"
            aria-pressed={tab === 'preview'}
            onClick={() => {
              setTab('preview')
            }}
          >
            Vista previa
          </button>
        </div>
      </div>
      {tab === 'write' ? (
        <textarea
          id={id}
          aria-labelledby={`${id}-label`}
          className="markdown-input"
          rows={10}
          maxLength={max}
          value={value}
          onChange={(e) => {
            onChange(e.target.value)
          }}
        />
      ) : (
        <div className="markdown-preview" aria-labelledby={`${id}-label`} role="region">
          {value ? <Markdown>{value}</Markdown> : <p>Nada que previsualizar.</p>}
        </div>
      )}
      <p className="field__help">
        Markdown: **negrita**, _cursiva_, [enlace](https://…), listas con «- ». {value.length}/{max}
      </p>
    </div>
  )
}
