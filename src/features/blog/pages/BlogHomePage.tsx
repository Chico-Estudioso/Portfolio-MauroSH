import { useCallback, useMemo } from 'react'
import { Link, useSearchParams } from 'react-router'
import { useAuth } from '@/features/auth/useAuth'
import { useAsync } from '@/shared/hooks/useAsync'
import { listCategories } from '../api/categories'
import { listPosts } from '../api/posts'
import { listPostStats } from '../api/profiles'
import { ForumView } from '../components/ForumView'
import { PostCard } from '../components/PostCard'
import { ShelfView } from '../components/ShelfView'
import { useBlogAccess } from '../hooks/useBlogAccess'
import { canPostIn } from '../permissions'
import { POST_STATUSES, STATUS_LABEL, type PostStats, type PostStatus } from '../types'
import { collectTags, filterPosts } from '../utils/filterPosts'

function isStatus(value: string | null): value is PostStatus {
  return value !== null && (POST_STATUSES as readonly string[]).includes(value)
}

export function BlogHomePage() {
  const { user } = useAuth()
  const access = useBlogAccess()
  const { isAdmin, isVip } = access
  const uid = user?.uid
  const [params, setParams] = useSearchParams()

  const load = useCallback(
    () =>
      Promise.all([
        listPosts({ all: isAdmin, uid, vip: isVip }),
        listCategories(isVip),
        // Las cuentas son un extra: si fallan, el blog se ve igual sin ellas
        listPostStats(isVip).catch(() => new Map<string, PostStats>()),
      ]).then(([posts, categories, stats]) => ({ posts, categories, stats })),
    [isAdmin, isVip, uid],
  )
  const data = useAsync(load, `${String(isAdmin)}:${String(isVip)}:${uid ?? ''}`)

  const category = params.get('categoria')
  const tag = params.get('tag')
  const rawQuery = params.get('q')?.trim() ?? ''
  const query = rawQuery === '' ? null : rawQuery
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
    const filtered = filterPosts(visible, { category, tag, status, query })
    const unfiltered = category === null && tag === null && status === null && query === null
    const featured = unfiltered ? filtered.find((p) => p.status === 'published') : undefined
    return {
      featured,
      rest: filtered.filter((p) => p !== featured),
      total: filtered.length,
      tags: collectTags(visible),
      categoriesById: new Map(categories.map((c) => [c.id, c])),
    }
  }, [data, category, tag, status, query, isAdmin])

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

  const { categories } = data.data
  // Una categoría de tipo estantería o foro tiene su propia vista
  const selected = category ? view.categoriesById.get(category) : undefined
  // El admin escribe desde «Nuevo post»; un miembro, si alguna categoría se lo permite
  const canPropose = !isAdmin && categories.some((c) => canPostIn(c, access))

  return (
    <section className="blog-home" aria-labelledby="blog-title">
      <div className="blog-home__header">
        <h1 id="blog-title">La mesa de cartas</h1>
        {canPropose && (
          <Link to="/secreto/editor" className="button button--primary">
            Publicar
          </Link>
        )}
      </div>

      {isAdmin && categories.length === 0 && (
        <p className="card blog-home__setup">
          Aún no hay categorías, así que no se puede publicar nada.{' '}
          <Link to="/secreto/ajustes">Crea la primera en el Panel del blog</Link>.
        </p>
      )}

      <div className="blog-search" role="search">
        <label htmlFor="buscar-blog" className="visually-hidden">
          Buscar en el blog
        </label>
        <input
          id="buscar-blog"
          type="search"
          placeholder="🔍 Buscar posts, fichas, hilos, tags o autores…"
          autoComplete="off"
          defaultValue={params.get('q') ?? ''}
          onChange={(e) => {
            setFilter('q', e.target.value.trim() ? e.target.value : null)
          }}
        />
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

      {selected?.type === 'estanteria' ? (
        <ShelfView posts={view.rest} category={selected} />
      ) : selected?.type === 'foro' ? (
        <ForumView posts={view.rest} category={selected} stats={data.data.stats} />
      ) : view.total === 0 ? (
        <p className="blog__state">
          {query
            ? `No hay cartas que encajen con «${query}». Prueba con otras palabras.`
            : 'No hay cartas en esta mano. Prueba con otro filtro.'}
        </p>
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
