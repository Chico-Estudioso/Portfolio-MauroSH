import { useCallback, useId, useState, type SubmitEvent } from 'react'
import { Link } from 'react-router'
import { useAuth } from '@/features/auth/useAuth'
import { deleteComment } from '@/features/blog/api/comments'
import { getBlogSettings, setMembersCanPost } from '@/features/blog/api/settings'
import { formatDate } from '@/features/blog/utils/formatDate'
import {
  getPrivateProfile,
  savePrivateProfile,
  saveProfile,
} from '@/features/portfolio/api/portfolio'
import { usePortfolio, type Lists } from '@/features/portfolio/hooks/usePortfolio'
import type { PrivateFields } from '@/features/portfolio/types'
import { useAsync } from '@/shared/hooks/useAsync'
import { listRecentComments } from '../api/moderation'
import { LastEdit } from '../components/LastEdit'
import '../admin.css'

function onlyVisible(lists: Lists): Lists {
  return {
    experience: lists.experience.filter((i) => i.visible),
    education: lists.education.filter((i) => i.visible),
    projects: lists.projects.filter((i) => i.visible),
    skills: lists.skills.filter((i) => i.visible),
    languages: lists.languages.filter((i) => i.visible),
  }
}

/** Panel de administración (la ruta exige rol admin y las reglas lo garantizan) */
export function AdminPage() {
  return (
    <section className="admin" aria-labelledby="admin-title">
      <h1 id="admin-title">Administración</h1>
      <div className="admin__grid">
        <QuickLinks />
        <CvExport />
        <CvUpload />
        <PrivateDataForm />
        <BlogSettingsBlock />
      </div>
      <CommentModeration />
    </section>
  )
}

function QuickLinks() {
  return (
    <div className="card admin__block">
      <h2>Editar contenido</h2>
      <p>
        El portfolio se edita en la propia web: ve a la home y pulsa{' '}
        <strong>«✏️ Modo edición»</strong> (abajo a la derecha).
      </p>
      <ul className="admin__links">
        <li>
          <Link className="button button--primary" to="/">
            Ir a la home
          </Link>
        </li>
        <li>
          <Link className="button" to="/secreto/editor">
            Nuevo post
          </Link>
        </li>
        <li>
          <Link className="button" to="/secreto/ajustes">
            Categorías del blog
          </Link>
        </li>
      </ul>
    </div>
  )
}

function CvExport() {
  const portfolio = usePortfolio(false)
  const [busy, setBusy] = useState<'public' | 'complete' | null>(null)
  const [error, setError] = useState<string | null>(null)

  async function exportCv(mode: 'public' | 'complete') {
    if (!portfolio.profile) return
    setBusy(mode)
    setError(null)
    try {
      const privateData = mode === 'complete' ? await getPrivateProfile() : null
      const { downloadCv } = await import('@/features/portfolio/cv/downloadCv')
      await downloadCv({
        profile: portfolio.profile,
        lists: onlyVisible(portfolio.lists),
        privateData,
      })
    } catch {
      setError('No se ha podido generar el CV.')
    } finally {
      setBusy(null)
    }
  }

  const ready = portfolio.status === 'ready' && portfolio.profile !== null

  return (
    <div className="card admin__block">
      <h2>Exportar CV</h2>
      <p>PDF generado con los datos visibles del portfolio.</p>
      <div className="admin__links">
        <button
          type="button"
          className="button button--primary"
          disabled={!ready || busy !== null}
          onClick={() => void exportCv('public')}
        >
          {busy === 'public' ? 'Generando…' : 'CV público'}
        </button>
        <button
          type="button"
          className="button"
          disabled={!ready || busy !== null}
          onClick={() => void exportCv('complete')}
        >
          {busy === 'complete' ? 'Generando…' : 'CV completo (con datos privados)'}
        </button>
      </div>
      <p className="field__help">
        El público no incluye teléfono ni dirección. Es el mismo que se descarga desde la home.
      </p>
      {error && (
        <p role="alert" className="form-error">
          {error}
        </p>
      )}
    </div>
  )
}

function CvUpload() {
  const { user } = useAuth()
  const portfolio = usePortfolio(false)
  const inputId = useId()
  const [busy, setBusy] = useState(false)
  const [status, setStatus] = useState<string | null>(null)
  const profile = portfolio.profile
  const current = profile?.cvFile ?? ''

  async function setCv(file: File | null) {
    if (!user || !profile) return
    setBusy(true)
    setStatus(null)
    try {
      const { uploadMedia, deleteMedia } = await import('@/shared/media/media')
      const cvFile = file ? await uploadMedia(file, 'pdf', user.uid) : ''
      const { updatedAt: _a, updatedBy: _b, ...fields } = profile
      await saveProfile({ ...fields, cvFile }, user.uid)
      if (current) await deleteMedia(current)
      setStatus(file ? 'CV subido. Es el que se descarga desde la home.' : 'CV quitado.')
    } catch (err) {
      setStatus(err instanceof Error ? err.message : 'No se ha podido guardar el CV.')
    } finally {
      setBusy(false)
    }
  }

  async function preview() {
    const { downloadMedia } = await import('@/shared/media/media')
    await downloadMedia(current)
  }

  return (
    <div className="card admin__block">
      <h2>Mi CV en PDF</h2>
      <p>
        {current
          ? 'Ahora mismo «Descargar CV» en la home da tu PDF subido.'
          : 'No hay PDF subido: «Descargar CV» genera uno automáticamente con los datos de la web.'}
      </p>
      <label htmlFor={inputId}>{current ? 'Reemplazar PDF' : 'Subir PDF (máx. 4,5 MB)'}</label>
      <input
        id={inputId}
        type="file"
        accept="application/pdf"
        disabled={busy || !profile}
        onChange={(e) => {
          const file = e.target.files?.[0]
          if (file) void setCv(file)
        }}
      />
      {current && (
        <div className="admin__links">
          <button type="button" className="button" onClick={() => void preview()}>
            Descargar el subido
          </button>
          <button
            type="button"
            className="button button--danger"
            disabled={busy}
            onClick={() => {
              if (window.confirm('¿Quitar tu PDF? Se volverá a generar el CV automático.')) {
                void setCv(null)
              }
            }}
          >
            Quitar PDF
          </button>
        </div>
      )}
      {busy && <p role="status">Guardando…</p>}
      {status && !busy && <p role="status">{status}</p>}
    </div>
  )
}

const PRIVATE_FIELDS: { key: keyof PrivateFields; label: string; type: string; max: number }[] = [
  { key: 'phone', label: 'Teléfono', type: 'tel', max: 30 },
  { key: 'address', label: 'Dirección', type: 'text', max: 300 },
  { key: 'birthDate', label: 'Fecha de nacimiento', type: 'date', max: 10 },
]

function PrivateDataForm() {
  const { user } = useAuth()
  const baseId = useId()
  const data = useAsync(getPrivateProfile)
  const [values, setValues] = useState<PrivateFields | null>(null)
  const [status, setStatus] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)

  const current: PrivateFields | null =
    values ??
    (data.status === 'success'
      ? {
          phone: data.data.phone,
          address: data.data.address,
          birthDate: data.data.birthDate,
        }
      : null)

  async function handleSubmit(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault()
    if (!user || !current) return
    setBusy(true)
    setStatus(null)
    try {
      await savePrivateProfile(current, user.uid)
      setStatus('Guardado.')
      data.reload()
    } catch {
      setStatus('No se ha podido guardar.')
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="card admin__block">
      <h2>Datos privados</h2>
      <p className="field__help">
        Solo los puede leer tu cuenta admin (lo garantizan las reglas). Se usan en el CV completo.
      </p>
      {data.status === 'loading' && <p role="status">Cargando…</p>}
      {data.status === 'error' && <p role="alert">No se han podido cargar.</p>}
      {current && (
        <form className="item-form" onSubmit={(e) => void handleSubmit(e)}>
          {data.status === 'success' && <LastEdit meta={data.data} />}
          {PRIVATE_FIELDS.map((f) => (
            <div key={f.key} className="field">
              <label htmlFor={`${baseId}-${f.key}`}>{f.label}</label>
              <input
                id={`${baseId}-${f.key}`}
                type={f.type}
                maxLength={f.max}
                autoComplete="off"
                value={current[f.key]}
                onChange={(e) => {
                  setValues({ ...current, [f.key]: e.target.value })
                }}
              />
            </div>
          ))}
          <div className="item-form__actions">
            <button type="submit" className="button button--primary" disabled={busy}>
              Guardar datos privados
            </button>
          </div>
          {status && <p role="status">{status}</p>}
        </form>
      )}
    </div>
  )
}

function BlogSettingsBlock() {
  const settings = useAsync(getBlogSettings)
  const [error, setError] = useState<string | null>(null)

  async function toggle(value: boolean) {
    setError(null)
    try {
      await setMembersCanPost(value)
      settings.reload()
    } catch {
      setError('No se ha podido guardar.')
    }
  }

  return (
    <div className="card admin__block">
      <h2>Ajustes del blog</h2>
      {settings.status === 'success' ? (
        <label className="switch">
          <input
            type="checkbox"
            checked={settings.data.membersCanPost}
            onChange={(e) => void toggle(e.target.checked)}
          />
          Los miembros pueden proponer posts (quedan pendientes de tu revisión)
        </label>
      ) : (
        <p role="status">Cargando…</p>
      )}
      {error && (
        <p role="alert" className="form-error">
          {error}
        </p>
      )}
    </div>
  )
}

function CommentModeration() {
  const load = useCallback(() => listRecentComments(), [])
  const comments = useAsync(load)
  // Borrados locales; se olvidan en cuanto llega una lista nueva del servidor
  const [removed, setRemoved] = useState<{ basis: unknown; keys: Set<string> }>({
    basis: null,
    keys: new Set(),
  })
  const [error, setError] = useState<string | null>(null)
  const basis = comments.status === 'success' ? comments.data : null
  const removedKeys = removed.basis === basis ? removed.keys : new Set<string>()

  async function handleDelete(slug: string, id: string) {
    if (!window.confirm('¿Borrar este comentario? No se puede deshacer.')) return
    setError(null)
    try {
      await deleteComment(slug, id)
      setRemoved({ basis, keys: new Set(removedKeys).add(`${slug}/${id}`) })
    } catch {
      setError('No se ha podido borrar el comentario.')
    }
  }

  return (
    <div className="card admin__block">
      <div className="field__row">
        <h2>Moderación de comentarios</h2>
        <button type="button" className="button" onClick={comments.reload}>
          Actualizar
        </button>
      </div>
      {comments.status === 'loading' && <p role="status">Cargando comentarios…</p>}
      {comments.status === 'error' && <p role="alert">No se han podido cargar.</p>}
      {comments.status === 'success' && (
        <ul className="moderation-list">
          {comments.data
            .filter((c) => !removedKeys.has(`${c.postSlug}/${c.id}`))
            .map((c) => (
              <li key={`${c.postSlug}/${c.id}`} className="moderation-item">
                <p className="moderation-item__meta">
                  <strong>{c.authorName}</strong> · {formatDate(c.createdAt)} · en{' '}
                  <Link to={`/secreto/${c.postSlug}`}>{c.postSlug}</Link>
                </p>
                <p className="moderation-item__content">{c.content}</p>
                <div className="moderation-item__actions">
                  <button
                    type="button"
                    className="link-button link-button--danger"
                    aria-label={`Borrar comentario de ${c.authorName}`}
                    onClick={() => void handleDelete(c.postSlug, c.id)}
                  >
                    Borrar
                  </button>
                </div>
              </li>
            ))}
          {comments.data.length === 0 && <li>No hay comentarios.</li>}
        </ul>
      )}
      {error && (
        <p role="alert" className="form-error">
          {error}
        </p>
      )}
    </div>
  )
}
