import { useCallback, useState } from 'react'
import { Link } from 'react-router'
import '@/features/admin/admin.css'
import { deleteReaction, listRecentReactions } from '@/features/admin/api/moderation'
import { CommentModeration } from '@/features/admin/components/CommentModeration'
import { useAsync } from '@/shared/hooks/useAsync'
import { listPosts, setThreadFlags } from '../../api/posts'
import { CHIP_LABEL } from '../../types'
import { formatDate } from '../../utils/formatDate'
import { useProfiles } from './useProfiles'

/** Comentarios recientes, hilos (fijar y cerrar) y reacciones (quitar) */
export function ModerationTab() {
  return (
    <div className="panel-section">
      <CommentModeration />
      <ThreadsBlock />
      <ReactionsBlock />
    </div>
  )
}

function ThreadsBlock() {
  const load = useCallback(
    () =>
      listPosts({ all: true, vip: true }).then((posts) =>
        posts.filter((p) => p.kind === 'thread' && p.status === 'published'),
      ),
    [],
  )
  const threads = useAsync(load)
  const [error, setError] = useState<string | null>(null)

  async function toggle(slug: string, flags: { pinned?: boolean; closed?: boolean }) {
    setError(null)
    try {
      await setThreadFlags(slug, flags)
      threads.reload()
    } catch {
      setError('No se ha podido cambiar el hilo.')
    }
  }

  return (
    <div className="card admin__block">
      <h2>Hilos del foro</h2>
      {threads.status === 'loading' && <p role="status">Cargando hilos…</p>}
      {threads.status === 'error' && <p role="alert">No se han podido cargar.</p>}
      {threads.status === 'success' &&
        (threads.data.length === 0 ? (
          <p>No hay hilos publicados.</p>
        ) : (
          <ul className="moderation-list">
            {threads.data.map((t) => (
              <li key={t.slug} className="moderation-item">
                <p className="moderation-item__meta">
                  <Link to={`/secreto/${t.slug}`}>{t.title}</Link> · {t.authorName}
                  {t.pinned && <span className="pill">📌 Fijado</span>}
                  {t.closed && <span className="pill">🔒 Cerrado</span>}
                </p>
                <div className="moderation-item__actions">
                  <button
                    type="button"
                    className="button"
                    onClick={() => void toggle(t.slug, { pinned: !t.pinned })}
                    aria-label={`${t.pinned ? 'Desfijar' : 'Fijar'} «${t.title}»`}
                  >
                    {t.pinned ? 'Desfijar' : 'Fijar'}
                  </button>
                  <button
                    type="button"
                    className="button"
                    onClick={() => void toggle(t.slug, { closed: !t.closed })}
                    aria-label={`${t.closed ? 'Reabrir' : 'Cerrar'} «${t.title}»`}
                  >
                    {t.closed ? 'Reabrir' : 'Cerrar'}
                  </button>
                </div>
              </li>
            ))}
          </ul>
        ))}
      {error && (
        <p role="alert" className="form-error">
          {error}
        </p>
      )}
    </div>
  )
}

function ReactionsBlock() {
  const load = useCallback(() => listRecentReactions(), [])
  const reactions = useAsync(load)
  const { profiles } = useProfiles()
  const [error, setError] = useState<string | null>(null)

  async function remove(postSlug: string, id: string) {
    setError(null)
    try {
      await deleteReaction(postSlug, id)
      reactions.reload()
    } catch {
      setError('No se ha podido quitar la reacción.')
    }
  }

  return (
    <div className="card admin__block">
      <div className="field__row">
        <h2>Reacciones recientes</h2>
        <button type="button" className="button" onClick={reactions.reload}>
          Actualizar
        </button>
      </div>
      {reactions.status === 'loading' && <p role="status">Cargando reacciones…</p>}
      {reactions.status === 'error' && <p role="alert">No se han podido cargar.</p>}
      {reactions.status === 'success' &&
        (reactions.data.length === 0 ? (
          <p>Nadie ha reaccionado todavía.</p>
        ) : (
          <ul className="moderation-list">
            {reactions.data.map((r) => {
              const who = profiles?.get(r.uid)?.displayName ?? 'Miembro'
              return (
                <li key={`${r.postSlug}/${r.id}`} className="moderation-item">
                  <p className="moderation-item__meta">
                    <span aria-hidden="true">{r.chip}</span>{' '}
                    <span className="visually-hidden">{CHIP_LABEL[r.chip]} </span>
                    {who} · {r.target === 'post' ? 'al post' : 'a un comentario de'}{' '}
                    <Link to={`/secreto/${r.postSlug}`}>{r.postSlug}</Link> ·{' '}
                    {formatDate(r.createdAt)}
                  </p>
                  <div className="moderation-item__actions">
                    <button
                      type="button"
                      className="link-button link-button--danger"
                      aria-label={`Quitar la reacción de ${who} en ${r.postSlug}`}
                      onClick={() => void remove(r.postSlug, r.id)}
                    >
                      Quitar
                    </button>
                  </div>
                </li>
              )
            })}
          </ul>
        ))}
      {error && (
        <p role="alert" className="form-error">
          {error}
        </p>
      )}
    </div>
  )
}
