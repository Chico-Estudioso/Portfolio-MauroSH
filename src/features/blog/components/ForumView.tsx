import { Link } from 'react-router'
import type { Category, Post } from '../types'
import { arrangeForum } from '../utils/shelf'
import { formatDate } from '../utils/formatDate'

/** Foro: lista de hilos, los fijados arriba */
export function ForumView({ posts, category }: { posts: Post[]; category: Category }) {
  const threads = arrangeForum(posts)
  return (
    <section className="forum" aria-label={`Foro ${category.name}`}>
      {threads.length === 0 ? (
        <p className="blog__state">Aún no hay hilos. ¿Abres el primero?</p>
      ) : (
        <ol className="forum__list">
          {threads.map((post) => {
            const date = post.publishedAt ?? post.createdAt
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
                    {post.authorName} ·{' '}
                    <time dateTime={date?.toISOString()}>{formatDate(date)}</time>
                    {post.pinned && <span className="pill">Fijado</span>}
                    {post.closed && <span className="pill">Cerrado</span>}
                    {post.status === 'pending' && <span className="pill">Pendiente</span>}
                  </p>
                </div>
              </li>
            )
          })}
        </ol>
      )}
    </section>
  )
}
