import { useCallback } from 'react'
import { Link, useParams } from 'react-router'
import { MediaImage } from '@/shared/media/MediaImage'
import { useAsync } from '@/shared/hooks/useAsync'
import { listCategories } from '../api/categories'
import { getPost } from '../api/posts'
import { CommentSection } from '../components/CommentSection'
import { useBlogAccess } from '../hooks/useBlogAccess'
import { canCommentIn } from '../permissions'
import { Markdown } from '@/shared/components/Markdown'
import { STATUS_LABEL } from '../types'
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
          <time dateTime={date?.toISOString()}>{formatDate(date)}</time> · {post.authorName}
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
        {isAdmin && (
          <p>
            <Link className="button" to={`/secreto/editor/${post.slug}`}>
              Editar post
            </Link>
          </p>
        )}
      </header>

      <Markdown>{post.content}</Markdown>

      {post.status === 'published' && (
        <CommentSection
          slug={post.slug}
          canComment={canCommentIn(category, access)}
          closedReason={
            category?.whoComments === 'vip'
              ? 'Aquí solo comentan los miembros VIP.'
              : 'Los comentarios de esta categoría están cerrados.'
          }
        />
      )}
    </article>
  )
}
