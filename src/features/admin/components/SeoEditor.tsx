import { useId, useState, type SubmitEvent } from 'react'
import { useAuth } from '@/features/auth/useAuth'
import { saveSeo } from '@/features/portfolio/api/portfolio'
import type { SeoSettings } from '@/features/portfolio/types'
import { ImageField } from './ImageField'
import { LastEdit } from './LastEdit'

type SeoFields = Pick<SeoSettings, 'title' | 'description' | 'image'>

/** Título, descripción e imagen que ven Google y las redes al compartir la web */
export function SeoEditor({ seo, onDone }: { seo: SeoSettings; onDone: () => void }) {
  const { user } = useAuth()
  const baseId = useId()
  const [values, setValues] = useState<SeoFields>({
    title: seo.title,
    description: seo.description,
    image: seo.image,
  })
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)

  async function handleSubmit(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault()
    if (!user) return
    setBusy(true)
    setError(null)
    try {
      await saveSeo(
        {
          title: values.title.trim(),
          description: values.description.trim(),
          image: values.image,
        },
        user.uid,
      )
      onDone()
    } catch {
      setError('No se ha podido guardar el SEO.')
      setBusy(false)
    }
  }

  return (
    <form className="item-form" onSubmit={(e) => void handleSubmit(e)} noValidate>
      <LastEdit meta={seo} />
      <div className="field">
        <label htmlFor={`${baseId}-title`}>Título de la pestaña y de Google</label>
        <input
          id={`${baseId}-title`}
          type="text"
          maxLength={70}
          placeholder="Tu nombre · tu titular"
          value={values.title}
          onChange={(e) => {
            setValues((prev) => ({ ...prev, title: e.target.value }))
          }}
        />
      </div>
      <div className="field">
        <label htmlFor={`${baseId}-description`}>Descripción (aparece en Google)</label>
        <textarea
          id={`${baseId}-description`}
          maxLength={200}
          rows={3}
          value={values.description}
          onChange={(e) => {
            setValues((prev) => ({ ...prev, description: e.target.value }))
          }}
        />
        <p className="field__help">{values.description.length}/200 caracteres.</p>
      </div>
      <ImageField
        label="Imagen al compartir el enlace"
        value={values.image}
        onChange={(image) => {
          setValues((prev) => ({ ...prev, image }))
        }}
      />
      <p className="field__help">
        Para la vista previa en redes (WhatsApp, LinkedIn…) usa una URL https: las imágenes subidas
        aquí se guardan en la base de datos y esas redes no pueden leerlas.
      </p>
      {error && (
        <p role="alert" className="form-error">
          {error}
        </p>
      )}
      <div className="item-form__actions">
        <button type="submit" className="button button--primary" disabled={busy}>
          {busy ? 'Guardando…' : 'Guardar SEO'}
        </button>
        <button type="button" className="button" onClick={onDone} disabled={busy}>
          Cancelar
        </button>
      </div>
    </form>
  )
}
