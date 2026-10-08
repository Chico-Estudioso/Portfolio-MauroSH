import { Link } from 'react-router'
import { MediaImage } from '@/shared/media/MediaImage'
import type { Category, Post } from '../types'
import { STATUS_LABEL } from '../types'
import { formatDate } from '../utils/formatDate'
import { RatingChip } from './RatingChip'

/** Color del palo: picas y tréboles en verde, corazones y rombos en rosa, el Joker en morado */
const SUIT_TONE: Record<string, string> = {
  '♠': 'black',
  '♣': 'black',
  '♥': 'red',
  '♦': 'red',
  '🃏': 'joker',
}

interface PostCardProps {
  post: Post
  category: Category | undefined
  /** La carta grande del post destacado */
  featured?: boolean
}

/** Un post como carta de baraja: palo de su categoría en las esquinas */
export function PostCard({ post, category, featured = false }: PostCardProps) {
  const suit = featured ? '🃏' : (category?.suit ?? '🃏')
  const date = post.publishedAt ?? post.createdAt

  return (
    <article
      className={featured ? 'playing-card playing-card--joker' : 'playing-card'}
      data-suit={SUIT_TONE[suit] ?? 'joker'}
    >
      <span className="playing-card__corner playing-card__corner--top" aria-hidden="true">
        {suit}
      </span>
      <span className="playing-card__corner playing-card__corner--bottom" aria-hidden="true">
        {suit}
      </span>

      {post.coverUrl && (
        <MediaImage className="playing-card__cover" source={post.coverUrl} loading="lazy" />
      )}

      <div className="playing-card__body">
        {featured && <p className="playing-card__label">La carta más reciente</p>}
        {post.review && <RatingChip rating={post.review.rating} />}
        {post.kind === 'thread' && <p className="playing-card__label">Hilo del foro</p>}
        {post.status !== 'published' && (
          <p className={`status-badge status-badge--${post.status}`}>{STATUS_LABEL[post.status]}</p>
        )}
        {featured ? (
          <h2 className="playing-card__title">
            <Link to={`/secreto/${post.slug}`} className="playing-card__link">
              {post.title}
            </Link>
          </h2>
        ) : (
          <h3 className="playing-card__title">
            <Link to={`/secreto/${post.slug}`} className="playing-card__link">
              {post.title}
            </Link>
          </h3>
        )}
        <p className="playing-card__meta">
          {category && (
            <span>
              <span aria-hidden="true">{category.suit}</span> {category.name} ·{' '}
            </span>
          )}
          <time dateTime={date?.toISOString()}>{formatDate(date)}</time>
        </p>
        {post.excerpt && <p className="playing-card__excerpt">{post.excerpt}</p>}
        {post.tags.length > 0 && (
          <ul className="tag-list" aria-label="Tags">
            {post.tags.map((tag) => (
              <li key={tag} className="tag">
                #{tag}
              </li>
            ))}
          </ul>
        )}
      </div>
    </article>
  )
}
