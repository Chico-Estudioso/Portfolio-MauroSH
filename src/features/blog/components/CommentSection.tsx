import { useEffect, useId, useState, type SubmitEvent } from 'react'
import { Link } from 'react-router'
import { useAuth } from '@/features/auth/useAuth'
import { hasRole } from '@/features/auth/roles'
import { addComment, deleteComment, subscribeComments } from '../api/comments'
import type { ReactionsState } from '../hooks/useReactions'
import { LIMITS, type Comment } from '../types'
import { celebrate } from '../utils/celebrate'
import { ReactionBar } from './ReactionBar'
import { formatDate } from '../utils/formatDate'
import { displayName } from '../utils/displayName'

interface CommentSectionProps {
  slug: string
  /** Según la categoría: todos, solo VIP o nadie (las reglas lo garantizan) */
  canComment?: boolean
  /** Por qué no se puede comentar, si no se puede */
  closedReason?: string
  /** «Comentarios» o, en un hilo, «Respuestas» */
  title?: string
  /** Fichas de reacción del post (incluyen las de cada comentario) */
  reactions?: ReactionsState
}

export function CommentSection({
  slug,
  canComment = true,
  closedReason,
  title = 'Comentarios',
  reactions,
}: CommentSectionProps) {
  const { user, role } = useAuth()
  const isAdmin = hasRole(role, 'admin')
  const [comments, setComments] = useState<Comment[] | null>(null)
  const [loadError, setLoadError] = useState(false)
  const [content, setContent] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const textareaId = useId()
  const counterId = useId()

  useEffect(
    () =>
      subscribeComments(
        slug,
        (data) => {
          setComments(data)
          setLoadError(false)
        },
        () => {
          setLoadError(true)
        },
      ),
    [slug],
  )

  async function handleSubmit(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault()
    const text = content.trim()
    if (!user || text.length === 0) return
    setBusy(true)
    setError(null)
    try {
      await addComment(slug, { uid: user.uid, name: displayName(user) }, text)
      setContent('')
      celebrate('small')
    } catch {
      setError('No se ha podido publicar el comentario.')
    } finally {
      setBusy(false)
    }
  }

  async function handleDelete(comment: Comment) {
    if (!window.confirm('¿Borrar este comentario? No se puede deshacer.')) return
    setError(null)
    try {
      await deleteComment(slug, comment.id)
    } catch {
      setError('No se ha podido borrar el comentario.')
    }
  }

  return (
    <section className="comments" aria-labelledby="comments-title">
      <h2 id="comments-title">
        {title}
        {comments && comments.length > 0 ? ` (${String(comments.length)})` : ''}
      </h2>

      {loadError && <p role="alert">No se han podido cargar los comentarios.</p>}
      {!loadError && comments === null && <p role="status">Cargando comentarios…</p>}
      {comments?.length === 0 && <p>Nadie ha dicho nada todavía. ¿Abres la partida?</p>}

      {comments && comments.length > 0 && (
        <ol className="comment-list">
          {comments.map((comment) => {
            const canDelete = isAdmin || comment.authorId === user?.uid
            return (
              <li key={comment.id} className="comment">
                <p className="comment__meta">
                  <strong>
                    <Link to={`/secreto/miembro/${comment.authorId}`}>{comment.authorName}</Link>
                  </strong>{' '}
                  ·{' '}
                  <time dateTime={comment.createdAt?.toISOString()}>
                    {formatDate(comment.createdAt)}
                  </time>
                </p>
                <p className="comment__content">{comment.content}</p>
                {reactions && (
                  <ReactionBar
                    compact
                    summary={reactions.summaryFor(comment.id)}
                    onReact={(chip) => void reactions.react(comment.id, chip)}
                    label={`el comentario de ${comment.authorName}`}
                  />
                )}
                {canDelete && (
                  <button
                    type="button"
                    className="link-button"
                    aria-label={`Borrar comentario de ${comment.authorName}`}
                    onClick={() => void handleDelete(comment)}
                  >
                    Borrar
                  </button>
                )}
              </li>
            )
          })}
        </ol>
      )}

      {user && !canComment && closedReason && <p className="field__help">{closedReason}</p>}

      {user && canComment && (
        <form className="comment-form" onSubmit={(e) => void handleSubmit(e)}>
          <label htmlFor={textareaId}>Tu comentario</label>
          <textarea
            id={textareaId}
            rows={4}
            maxLength={LIMITS.comment}
            required
            aria-describedby={counterId}
            value={content}
            onChange={(e) => {
              setContent(e.target.value)
            }}
          />
          <p id={counterId} className="comment-form__counter">
            {content.length}/{LIMITS.comment}
          </p>
          <button
            type="submit"
            className="button button--primary"
            disabled={busy || content.trim().length === 0}
          >
            Comentar
          </button>
        </form>
      )}

      {error && (
        <p role="alert" className="form-error">
          {error}
        </p>
      )}
    </section>
  )
}
