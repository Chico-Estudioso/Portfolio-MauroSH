import { useCallback, useMemo } from 'react'
import { Link, useSearchParams } from 'react-router'
import { useAuth } from '@/features/auth/useAuth'
import { hasRole } from '@/features/auth/roles'
import { useAsync } from '@/shared/hooks/useAsync'
import { listCategories } from '../api/categories'
import { listPosts } from '../api/posts'
import { getBlogSettings } from '../api/settings'
import { PostCard } from '../components/PostCard'
import { POST_STATUSES, STATUS_LABEL, type PostStatus } from '../types'
import { collectTags, filterPosts } from '../utils/filterPosts'

function isStatus(value: string | null): value is PostStatus {
  return value !== null && (POST_STATUSES as readonly string[]).includes(value)
}

export function BlogHomePage() {
  const { user, role } = useAuth()
  const isAdmin = hasRole(role, 'admin')
  const uid = user?.uid
  const [params, setParams] = useSearchParams()

  const load = useCallback(
    () =>
      Promise.all([listPosts({ all: isAdmin, uid }), listCategories(), getBlogSettings()]).then(
        ([posts, categories, settings]) => ({ posts, categories, settings }),
      ),
    [isAdmin, uid],
  )
  const data = useAsync(load, `${String(isAdmin)}:${uid ?? ''}`)

  const category = params.get('categoria')
  const tag = params.get('tag')
  const statusParam = params.get('estado')
  const status = isAdmin && isStatus(statusParam) ? statusParam : null

  function setFilter(key: string, value: string | null) {
    const next = new URLSearchParams(params)
    if (value === null) next.delete(key)
    else next.set(key, value)
    setParams(next, { replace: true })
  }

  const view = useMemo(() => {
    if (data.status !== 'success') return null
    const { posts, categories } = data.data
    // Admin: sin chip de estado solo ve lo publicado. Member: lo publicado + sus propuestas.
    const visible =
      isAdmin && status === null ? posts.filter((p) => p.status === 'published') : posts
    const filtered = filterPosts(visible, { category, tag, status })
    const unfiltered = category === null && tag === null && status === null
    const featured = unfiltered ? filtered.find((p) => p.status === 'published') : undefined
    return {
      featured,
      rest: filtered.filter((p) => p !== featured),
      total: filtered.length,
      tags: collectTags(visible),
      categoriesById: new Map(categories.map((c) => [c.id, c])),
    }
  }, [data, category, tag, status, isAdmin])

  if (data.status === 'loading') {
    return (
      <p role="status" className="blog__state">
        Barajando las cartas…
      </p>
    )
  }

  if (data.status === 'error' || !view) {
    return (
      <div role="alert" className="blog__state">
        <p>No se han podido cargar los posts.</p>
        <button type="button" className="button" onClick={data.reload}>
          Reintentar
        </button>
      </div>
    )
  }

  const { categories, settings } = data.data
  const canPropose = !isAdmin && settings.membersCanPost

  return (
    <section className="blog-home" aria-labelledby="blog-title">
      <div className="blog-home__header">
        <h1 id="blog-title">La mesa de cartas</h1>
        {canPropose && (
          <Link to="/secreto/editor" className="button button--primary">
            Proponer post
          </Link>
        )}
      </div>

      <div className="blog-filters">
        <div className="chip-row" role="group" aria-label="Filtrar por categoría">
          <button
            type="button"
            className="chip"
            aria-pressed={category === null}
            onClick={() => {
              setFilter('categoria', null)
            }}
          >
            Todas
          </button>
          {categories.map((c) => (
            <button
              key={c.id}
              type="button"
              className="chip"
              aria-pressed={category === c.id}
              onClick={() => {
                setFilter('categoria', category === c.id ? null : c.id)
              }}
            >
              <span aria-hidden="true">{c.suit}</span> {c.name}
            </button>
          ))}
        </div>

        {view.tags.length > 0 && (
          <div className="field field--inline">
            <label htmlFor="filtro-tag">Tag</label>
            <select
              id="filtro-tag"
              value={tag ?? ''}
              onChange={(e) => {
                setFilter('tag', e.target.value || null)
              }}
            >
              <option value="">Todos</option>
              {view.tags.map((t) => (
                <option key={t} value={t}>
                  #{t}
                </option>
              ))}
            </select>
          </div>
        )}

        {isAdmin && (
          <div className="chip-row" role="group" aria-label="Filtrar por estado">
            {(['draft', 'pending'] as const).map((s) => (
              <button
                key={s}
                type="button"
                className="chip"
                aria-pressed={status === s}
                onClick={() => {
                  setFilter('estado', status === s ? null : s)
                }}
              >
                {STATUS_LABEL[s]}
              </button>
            ))}
          </div>
        )}
      </div>

      {view.total === 0 ? (
        <p className="blog__state">No hay cartas en esta mano. Prueba con otro filtro.</p>
      ) : (
        <>
          {view.featured && (
            <div className="blog-home__featured">
              <PostCard
                post={view.featured}
                category={view.categoriesById.get(view.featured.categoryId)}
                featured
              />
            </div>
          )}
          {view.rest.length > 0 && (
            <ul className="card-grid" aria-label="Posts">
              {view.rest.map((post) => (
                <li key={post.slug}>
                  <PostCard post={post} category={view.categoriesById.get(post.categoryId)} />
                </li>
              ))}
            </ul>
          )}
        </>
      )}
    </section>
  )
}
