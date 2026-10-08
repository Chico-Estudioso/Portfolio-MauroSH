import { useCallback, useState } from 'react'
import { Link, useParams } from 'react-router'
import { MediaImage } from '@/shared/media/MediaImage'
import { useAsync } from '@/shared/hooks/useAsync'
import { listCategories } from '../api/categories'
import { getPost, setThreadFlags } from '../api/posts'
import { CommentSection } from '../components/CommentSection'
import { RatingChip } from '../components/RatingChip'
import { ReactionBar } from '../components/ReactionBar'
import { useBlogAccess } from '../hooks/useBlogAccess'
import { useReactions } from '../hooks/useReactions'
import { canCommentIn } from '../permissions'
import { Markdown } from '@/shared/components/Markdown'
import { PROGRESS_LABEL, STATUS_LABEL } from '../types'
import { formatDate } from '../utils/formatDate'

export function PostPage() {
  const { slug = '' } = useParams()
  const access = useBlogAccess()
  const { isAdmin, isVip } = access

  const load = useCallback(
    () =>
      Promise.all([getPost(slug), listCategories(isVip)]).then(([post, categories]) => ({
        post,
        category: categories.find((c) => c.id === post?.categoryId),
      })),
    [slug, isVip],
  )
  const data = useAsync(load, `${slug}:${String(isVip)}`)
  // Solo hay fichas en lo publicado (las reglas no dejan leerlas en borradores)
  const published = data.status === 'success' && data.data.post?.status === 'published'
  const reactions = useReactions(slug, published)

  if (data.status === 'loading') {
    return (
      <p role="status" className="blog__state">
        Dando la vuelta a la carta…
      </p>
    )
  }

  // Un post sin permiso de lectura (borrador ajeno) se trata igual que uno que no existe
  if (data.status === 'error' || !data.data.post) {
    return (
      <section className="blog__state">
        <h1>Carta no encontrada</h1>
        <p>
          Este post no existe o no está publicado. <Link to="/secreto">Volver a la mesa</Link>
        </p>
      </section>
    )
  }

  const { post, category } = data.data
  const date = post.publishedAt ?? post.createdAt

  return (
    <article className="post">
      <p className="post__back">
        <Link to="/secreto">← Volver a la mesa</Link>
      </p>

      {post.coverUrl && <MediaImage className="post__cover" source={post.coverUrl} />}

      <header className="post__header">
        {post.status !== 'published' && (
          <p className={`status-badge status-badge--${post.status}`}>{STATUS_LABEL[post.status]}</p>
        )}
        <h1>{post.title}</h1>
        <p className="post__meta">
          {category && (
            <Link to={`/secreto?categoria=${category.id}`}>
              <span aria-hidden="true">{category.suit}</span> {category.name}
            </Link>
          )}
          {category && ' · '}
          <time dateTime={date?.toISOString()}>{formatDate(date)}</time> ·{' '}
          <Link to={`/secreto/miembro/${post.authorId}`}>{post.authorName}</Link>
        </p>
        {post.tags.length > 0 && (
          <ul className="tag-list" aria-label="Tags">
            {post.tags.map((tag) => (
              <li key={tag}>
                <Link className="tag" to={`/secreto?tag=${encodeURIComponent(tag)}`}>
                  #{tag}
                </Link>
              </li>
            ))}
          </ul>
        )}
        {post.review && (
          <div className="post__review">
            <RatingChip rating={post.review.rating} large />
            <p>
              <strong>{PROGRESS_LABEL[post.review.progress]}</strong>
              {post.review.platform && ` · ${post.review.platform}`}
              {post.review.relatedSlug && (
                <>
                  {' · '}
                  <Link to={`/secreto/${post.review.relatedSlug}`}>Leer la opinión completa</Link>
                </>
              )}
            </p>
          </div>
        )}
        {post.kind === 'thread' && (post.pinned || post.closed) && (
          <p className="post__flags">
            {post.pinned && <span className="pill">📌 Fijado</span>}
            {post.closed && <span className="pill">🔒 Cerrado</span>}
          </p>
        )}
        {isAdmin && (
          <p className="post__admin">
            <Link className="button" to={`/secreto/editor/${post.slug}`}>
              Editar
            </Link>
            {post.kind === 'thread' && (
              <ThreadControls
                slug={post.slug}
                pinned={post.pinned}
                closed={post.closed}
                onChange={data.reload}
              />
            )}
          </p>
        )}
      </header>

      <Markdown>{post.content}</Markdown>

      {post.status === 'published' && (
        <div className="post__reactions">
          <ReactionBar
            summary={reactions.summaryFor('post')}
            onReact={(chip) => void reactions.react('post', chip)}
            label="este post"
          />
          {reactions.error && (
            <p role="alert" className="form-error">
              No se han podido guardar o cargar las fichas.
            </p>
          )}
        </div>
      )}

      {post.status === 'published' && (
        <CommentSection
          slug={post.slug}
          canComment={(!post.closed || isAdmin) && canCommentIn(category, access)}
          closedReason={
            post.closed
              ? 'Este hilo está cerrado: ya no admite respuestas.'
              : category?.whoComments === 'vip'
                ? 'Aquí solo comentan los miembros VIP.'
                : 'Los comentarios de esta categoría están cerrados.'
          }
          title={post.kind === 'thread' ? 'Respuestas' : 'Comentarios'}
          reactions={reactions}
        />
      )}
    </article>
  )
}

/** Solo admin: fijar o cerrar un hilo */
function ThreadControls({
  slug,
  pinned,
  closed,
  onChange,
}: {
  slug: string
  pinned: boolean
  closed: boolean
  onChange: () => void
}) {
  const [busy, setBusy] = useState(false)
  async function toggle(flags: { pinned?: boolean; closed?: boolean }) {
    setBusy(true)
    try {
      await setThreadFlags(slug, flags)
      onChange()
    } finally {
      setBusy(false)
    }
  }
  return (
    <>
      <button
        type="button"
        className="button"
        disabled={busy}
        onClick={() => void toggle({ pinned: !pinned })}
      >
        {pinned ? 'Desfijar' : 'Fijar arriba'}
      </button>
      <button
        type="button"
        className="button"
        disabled={busy}
        onClick={() => void toggle({ closed: !closed })}
      >
        {closed ? 'Reabrir hilo' : 'Cerrar hilo'}
      </button>
    </>
  )
}
