import { useCallback, useState } from 'react'
import { Link } from 'react-router'
import { Markdown } from '@/shared/components/Markdown'
import { useAsync } from '@/shared/hooks/useAsync'
import { listCategories } from '../../api/categories'
import { approvePost, deletePost, listPosts } from '../../api/posts'
import { celebrate } from '../../utils/celebrate'
import { formatDate } from '../../utils/formatDate'
import { RatingChip } from '../RatingChip'

const KIND_LABEL = { post: 'Post', review: 'Ficha', thread: 'Hilo' } as const

/** Propuestas de los miembros que esperan revisión: previsualizar, aprobar o rechazar */
export function PendingTab() {
  const load = useCallback(
    () =>
      Promise.all([listPosts({ all: true, vip: true }), listCategories(true)]).then(
        ([posts, categories]) => ({
          pending: posts.filter((p) => p.status === 'pending'),
          categories: new Map(categories.map((c) => [c.id, c])),
        }),
      ),
    [],
  )
  const data = useAsync(load)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [announcement, setAnnouncement] = useState('')

  async function run(action: () => Promise<void>, done: string, failMessage: string) {
    setBusy(true)
    setError(null)
    try {
      await action()
      setAnnouncement(done)
      data.reload()
    } catch {
      setError(failMessage)
    } finally {
      setBusy(false)
    }
  }

  if (data.status === 'loading') return <p role="status">Cargando propuestas…</p>
  if (data.status === 'error') return <p role="alert">No se han podido cargar las propuestas.</p>

  const { pending, categories } = data.data
  return (
    <section aria-labelledby="pending-title" className="panel-section">
      <h2 id="pending-title">Pendientes de revisión</h2>
      {pending.length === 0 ? (
        <p>No hay nada esperando. Mesa limpia. 🃏</p>
      ) : (
        <ul className="pending-list">
          {pending.map((post) => {
            const category = categories.get(post.categoryId)
            return (
              <li key={post.slug} className="card pending-item">
                <p className="pending-item__meta">
                  <span className="pill">{KIND_LABEL[post.kind]}</span>
                  {category && (
                    <span>
                      <span aria-hidden="true">{category.suit}</span> {category.name}
                    </span>
                  )}
                  <span>
                    de <Link to={`/secreto/miembro/${post.authorId}`}>{post.authorName}</Link> ·{' '}
                    {formatDate(post.createdAt)}
                  </span>
                </p>
                <h3>{post.title}</h3>
                {post.review && <RatingChip rating={post.review.rating} />}
                <details>
                  <summary>Previsualizar</summary>
                  <Markdown>{post.content}</Markdown>
                </details>
                <div className="pending-item__actions">
                  <button
                    type="button"
                    className="button button--primary"
                    disabled={busy}
                    onClick={() =>
                      void run(
                        async () => {
                          await approvePost(post.slug)
                          celebrate('small')
                        },
                        `«${post.title}» publicado.`,
                        'No se ha podido aprobar.',
                      )
                    }
                  >
                    Aprobar y publicar
                  </button>
                  <Link className="button" to={`/secreto/editor/${post.slug}`}>
                    Editar antes
                  </Link>
                  <button
                    type="button"
                    className="button button--danger"
                    disabled={busy}
                    onClick={() => {
                      if (window.confirm(`¿Rechazar y borrar «${post.title}»?`)) {
                        void run(
                          () => deletePost(post.slug),
                          `«${post.title}» rechazado.`,
                          'No se ha podido rechazar.',
                        )
                      }
                    }}
                  >
                    Rechazar
                  </button>
                </div>
              </li>
            )
          })}
        </ul>
      )}
      <p className="visually-hidden" aria-live="polite">
        {announcement}
      </p>
      {error && (
        <p role="alert" className="form-error">
          {error}
        </p>
      )}
    </section>
  )
}
