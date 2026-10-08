import { useCallback, useState } from 'react'
import { Link } from 'react-router'
import { deleteComment } from '@/features/blog/api/comments'
import { formatDate } from '@/features/blog/utils/formatDate'
import { useAsync } from '@/shared/hooks/useAsync'
import { listRecentComments } from '../api/moderation'

/** Últimos comentarios de todo el blog, con borrado (solo admin) */
export function CommentModeration() {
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
