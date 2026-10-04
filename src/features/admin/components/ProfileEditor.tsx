import { useId, useState, type SubmitEvent } from 'react'
import { useAuth } from '@/features/auth/useAuth'
import { saveProfile } from '@/features/portfolio/api/portfolio'
import type { Profile, ProfileFields } from '@/features/portfolio/types'
import { ImageField } from './ImageField'
import { LastEdit } from './LastEdit'
import { MarkdownField } from './MarkdownField'

const TEXT_FIELDS: { key: keyof ProfileFields; label: string; max: number; type?: string }[] = [
  { key: 'name', label: 'Nombre *', max: 80 },
  { key: 'headline', label: 'Titular', max: 160 },
  { key: 'location', label: 'Ubicación', max: 120 },
  { key: 'email', label: 'Email público', max: 120, type: 'email' },
  { key: 'github', label: 'GitHub (URL)', max: 300, type: 'url' },
  { key: 'linkedin', label: 'LinkedIn (URL)', max: 300, type: 'url' },
]

const EMPTY: ProfileFields = {
  name: '',
  headline: '',
  about: '',
  email: '',
  github: '',
  linkedin: '',
  location: '',
  photoUrl: '',
  cvFile: '',
}

export function ProfileEditor({
  profile,
  onDone,
}: {
  profile: Profile | null
  onDone: () => void
}) {
  const { user } = useAuth()
  const baseId = useId()
  const [values, setValues] = useState<ProfileFields>(() =>
    profile
      ? {
          name: profile.name,
          headline: profile.headline,
          about: profile.about,
          email: profile.email,
          github: profile.github,
          linkedin: profile.linkedin,
          location: profile.location,
          photoUrl: profile.photoUrl,
          cvFile: profile.cvFile,
        }
      : EMPTY,
  )
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const set = (key: keyof ProfileFields, value: string) => {
    setValues((prev) => ({ ...prev, [key]: value }))
  }

  async function handleSubmit(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault()
    if (!user) return
    if (!values.name.trim()) {
      setError('El nombre es obligatorio.')
      return
    }
    setBusy(true)
    setError(null)
    try {
      await saveProfile(values, user.uid)
      onDone()
    } catch {
      setError('No se ha podido guardar el perfil.')
      setBusy(false)
    }
  }

  return (
    <form className="item-form" onSubmit={(e) => void handleSubmit(e)} noValidate>
      {profile && <LastEdit meta={profile} />}
      {TEXT_FIELDS.map((f) => (
        <div key={f.key} className="field">
          <label htmlFor={`${baseId}-${f.key}`}>{f.label}</label>
          <input
            id={`${baseId}-${f.key}`}
            type={f.type ?? 'text'}
            maxLength={f.max}
            value={values[f.key]}
            onChange={(e) => {
              set(f.key, e.target.value)
            }}
          />
        </div>
      ))}
      <MarkdownField
        label="Sobre mí"
        max={5000}
        value={values.about}
        onChange={(v) => {
          set('about', v)
        }}
      />
      <ImageField
        label="Foto"
        value={values.photoUrl}
        onChange={(url) => {
          set('photoUrl', url)
        }}
      />
      {error && (
        <p role="alert" className="form-error">
          {error}
        </p>
      )}
      <div className="item-form__actions">
        <button type="submit" className="button button--primary" disabled={busy}>
          {busy ? 'Guardando…' : 'Guardar perfil'}
        </button>
        <button type="button" className="button" onClick={onDone} disabled={busy}>
          Cancelar
        </button>
      </div>
    </form>
  )
}
