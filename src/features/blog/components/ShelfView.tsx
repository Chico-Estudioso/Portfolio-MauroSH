import { useState } from 'react'
import { Link } from 'react-router'
import { MediaImage } from '@/shared/media/MediaImage'
import { PROGRESS, PROGRESS_LABEL, type Category, type Post, type Progress } from '../types'
import { arrangeShelf, type ShelfSort } from '../utils/shelf'
import { RatingChip } from './RatingChip'

/** Estantería: fichas como cartas sobre baldas, con filtro por estado y orden */
export function ShelfView({ posts, category }: { posts: Post[]; category: Category }) {
  const [progress, setProgress] = useState<Progress | null>(null)
  const [sort, setSort] = useState<ShelfSort>('fecha')
  const items = arrangeShelf(posts, progress, sort)

  return (
    <section className="shelf" aria-label={`Estantería ${category.name}`}>
      <div className="blog-filters">
        <div className="chip-row" role="group" aria-label="Filtrar por estado">
          <button
            type="button"
            className="chip"
            aria-pressed={progress === null}
            onClick={() => {
              setProgress(null)
            }}
          >
            Todo
          </button>
          {PROGRESS.map((p) => (
            <button
              key={p}
              type="button"
              className="chip"
              aria-pressed={progress === p}
              onClick={() => {
                setProgress(progress === p ? null : p)
              }}
            >
              {PROGRESS_LABEL[p]}
            </button>
          ))}
        </div>
        <div className="field field--inline">
          <label htmlFor="orden-estanteria">Ordenar por</label>
          <select
            id="orden-estanteria"
            value={sort}
            onChange={(e) => {
              setSort(e.target.value as ShelfSort)
            }}
          >
            <option value="fecha">Lo último</option>
            <option value="nota">Mejor nota</option>
          </select>
        </div>
      </div>

      {items.length === 0 ? (
        <p className="blog__state">Esta balda está vacía.</p>
      ) : (
        <ul className="shelf__grid" aria-label="Fichas">
          {items.map((post) => (
            <li key={post.slug}>
              <article className="shelf-card">
                {post.coverUrl ? (
                  <MediaImage className="shelf-card__cover" source={post.coverUrl} loading="lazy" />
                ) : (
                  <span className="shelf-card__cover shelf-card__cover--empty" aria-hidden="true">
                    {category.suit}
                  </span>
                )}
                {post.review && <RatingChip rating={post.review.rating} />}
                <h3 className="shelf-card__title">
                  <Link to={`/secreto/${post.slug}`} className="playing-card__link">
                    {post.title}
                  </Link>
                </h3>
                {post.review && (
                  <p className="shelf-card__meta">
                    {PROGRESS_LABEL[post.review.progress]}
                    {post.review.platform && ` · ${post.review.platform}`}
                  </p>
                )}
              </article>
            </li>
          ))}
        </ul>
      )}
    </section>
  )
}
