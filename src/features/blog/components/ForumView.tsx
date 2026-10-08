import { Link } from 'react-router'
import type { Category, Post, PostStats } from '../types'
import { arrangeForum } from '../utils/shelf'
import { formatDate } from '../utils/formatDate'

/** Foro: lista de hilos, los fijados arriba */
export function ForumView({
  posts,
  category,
  stats,
}: {
  posts: Post[]
  category: Category
  /** Respuestas y último movimiento de cada hilo (si se han podido cargar) */
  stats?: Map<string, PostStats>
}) {
  const threads = arrangeForum(posts)
  return (
    <section className="forum" aria-label={`Foro ${category.name}`}>
      {threads.length === 0 ? (
        <p className="blog__state">Aún no hay hilos. ¿Abres el primero?</p>
      ) : (
        <ol className="forum__list">
          {threads.map((post) => {
            const date = post.publishedAt ?? post.createdAt
            const counts = stats?.get(post.slug)
            const last = counts?.lastActivity ?? date
            return (
              <li key={post.slug} className={`forum-row${post.pinned ? ' is-pinned' : ''}`}>
                <span className="forum-row__icon" aria-hidden="true">
                  {post.pinned ? '📌' : category.suit}
                </span>
                <div className="forum-row__body">
                  <Link to={`/secreto/${post.slug}`} className="forum-row__title">
                    {post.title}
                  </Link>
                  <p className="forum-row__meta">
                    <Link to={`/secreto/miembro/${post.authorId}`}>{post.authorName}</Link> ·{' '}
                    <time dateTime={date?.toISOString()}>{formatDate(date)}</time>
                    {post.pinned && <span className="pill">Fijado</span>}
                    {post.closed && <span className="pill">Cerrado</span>}
                    {post.status === 'pending' && <span className="pill">Pendiente</span>}
                  </p>
                </div>
                {counts && (
                  <p className="forum-row__counts">
                    <span>
                      💬 {counts.comments}
                      <span className="visually-hidden"> respuestas</span>
                    </span>
                    <span>
                      <span className="visually-hidden">Último movimiento: </span>
                      <time dateTime={last?.toISOString()}>{formatDate(last)}</time>
                    </span>
                  </p>
                )}
              </li>
            )
          })}
        </ol>
      )}
    </section>
  )
}
