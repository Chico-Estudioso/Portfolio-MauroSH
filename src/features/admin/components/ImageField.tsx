import { useId, useState } from 'react'
import { uploadPortfolioImage, validateImage } from '../editor/upload'

interface ImageFieldProps {
  label: string
  value: string
  onChange: (url: string) => void
}

/** Imagen por URL o subida a Firebase Storage */
export function ImageField({ label, value, onChange }: ImageFieldProps) {
  const urlId = useId()
  const fileId = useId()
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)

  async function handleFile(file: File | undefined) {
    if (!file) return
    const invalid = validateImage(file)
    if (invalid) {
      setError(invalid)
      return
    }
    setBusy(true)
    setError(null)
    try {
      onChange(await uploadPortfolioImage(file))
    } catch {
      setError(
        'No se ha podido subir. Si es en producción, Storage necesita el plan Blaze: pega una URL.',
      )
    } finally {
      setBusy(false)
    }
  }

  return (
    <fieldset className="field image-field">
      <legend>{label}</legend>
      <label htmlFor={urlId}>URL de la imagen</label>
      <input
        id={urlId}
        type="url"
        inputMode="url"
        placeholder="https://…"
        value={value}
        onChange={(e) => {
          onChange(e.target.value)
        }}
      />
      <label htmlFor={fileId}>o sube un archivo (PNG, JPG, WebP, GIF, AVIF; menos de 5 MB)</label>
      <input
        id={fileId}
        type="file"
        accept="image/png,image/jpeg,image/webp,image/gif,image/avif"
        disabled={busy}
        onChange={(e) => void handleFile(e.target.files?.[0])}
      />
      {busy && <p role="status">Subiendo…</p>}
      {error && (
        <p role="alert" className="form-error">
          {error}
        </p>
      )}
      {value && (
        <div className="image-field__preview">
          <img src={value} alt={`Vista previa: ${label}`} />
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
