import { useId, useState } from 'react'
import { useAuth } from '@/features/auth/useAuth'
import { isMediaRef, validateUpload } from '@/shared/media/encoding'
import { MediaImage } from '@/shared/media/MediaImage'

interface ImageFieldProps {
  label: string
  value: string
  onChange: (value: string) => void
}

/** Imagen subida desde el ordenador (se guarda comprimida en Firestore) o pegando una URL */
export function ImageField({ label, value, onChange }: ImageFieldProps) {
  const { user } = useAuth()
  const urlId = useId()
  const fileId = useId()
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const uploaded = isMediaRef(value)

  async function handleFile(file: File | undefined) {
    if (!file || !user) return
    const invalid = validateUpload(file, 'image')
    if (invalid) {
      setError(invalid)
      return
    }
    setBusy(true)
    setError(null)
    try {
      const { uploadMedia } = await import('@/shared/media/media')
      onChange(await uploadMedia(file, 'image', user.uid))
    } catch (err) {
      setError(err instanceof Error ? err.message : 'No se ha podido subir la imagen.')
    } finally {
      setBusy(false)
    }
  }

  return (
    <fieldset className="field image-field">
      <legend>{label}</legend>
      <label htmlFor={fileId}>Sube una imagen desde tu ordenador (se optimiza sola)</label>
      <input
        id={fileId}
        type="file"
        accept="image/png,image/jpeg,image/webp,image/gif,image/avif"
        disabled={busy}
        onChange={(e) => void handleFile(e.target.files?.[0])}
      />
      <label htmlFor={urlId}>o pega la URL de una imagen</label>
      <input
        id={urlId}
        type="url"
        inputMode="url"
        placeholder="https://…"
        value={uploaded ? '' : value}
        disabled={uploaded}
        onChange={(e) => {
          onChange(e.target.value)
        }}
      />
      {uploaded && <p className="field__help">Imagen subida a la web.</p>}
      {busy && <p role="status">Optimizando y subiendo…</p>}
      {error && (
        <p role="alert" className="form-error">
          {error}
        </p>
      )}
      {value && (
        <div className="image-field__preview">
          <MediaImage source={value} alt={`Vista previa: ${label}`} />
          <button
            type="button"
            className="link-button"
            onClick={() => {
              onChange('')
            }}
          >
            Quitar imagen
          </button>
        </div>
      )}
    </fieldset>
  )
}
