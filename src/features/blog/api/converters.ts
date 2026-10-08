import { Timestamp, type DocumentData } from 'firebase/firestore'
import {
  AUDIENCES,
  CATEGORY_TYPES,
  POST_KINDS,
  POST_STATUSES,
  PROGRESS,
  SUITS,
  WHO_COMMENTS,
  WHO_POSTS,
  type Category,
  type Comment,
  type Post,
  type PostStatus,
  type ReviewInfo,
  type Suit,
} from '../types'

const str = (value: unknown, fallback = ''): string =>
  typeof value === 'string' ? value : fallback

const date = (value: unknown): Date | null => (value instanceof Timestamp ? value.toDate() : null)

const isStatus = (value: unknown): value is PostStatus =>
  typeof value === 'string' && (POST_STATUSES as readonly string[]).includes(value)

const isSuit = (value: unknown): value is Suit =>
  typeof value === 'string' && (SUITS as readonly string[]).includes(value)

/** Valor de una lista cerrada o, si no encaja, el de por defecto */
function oneOf<T extends string>(list: readonly T[], value: unknown, fallback: T): T {
  return typeof value === 'string' && (list as readonly string[]).includes(value)
    ? (value as T)
    : fallback
}

function toReview(value: unknown): ReviewInfo | null {
  if (typeof value !== 'object' || value === null) return null
  const r = value as Record<string, unknown>
  const rating = typeof r.rating === 'number' ? Math.min(10, Math.max(1, Math.round(r.rating))) : 5
  return {
    rating,
    progress: oneOf(PROGRESS, r.progress, 'pendiente'),
    platform: str(r.platform),
    relatedSlug: typeof r.relatedSlug === 'string' && r.relatedSlug ? r.relatedSlug : null,
  }
}

export function toPost(slug: string, data: DocumentData): Post {
  const tags: unknown = data.tags
  return {
    slug,
    title: str(data.title, '(sin título)'),
    content: str(data.content),
    excerpt: str(data.excerpt),
    categoryId: str(data.categoryId),
    tags: Array.isArray(tags) ? tags.filter((t): t is string => typeof t === 'string') : [],
    coverUrl: typeof data.coverUrl === 'string' && data.coverUrl ? data.coverUrl : null,
    authorId: str(data.authorId),
    authorName: str(data.authorName, 'Anónimo'),
    status: isStatus(data.status) ? data.status : 'draft',
    kind: oneOf(POST_KINDS, data.kind, 'post'),
    vipOnly: data.vipOnly === true,
    review: toReview(data.review),
    pinned: data.pinned === true,
    closed: data.closed === true,
    createdAt: date(data.createdAt),
    updatedAt: date(data.updatedAt),
    publishedAt: date(data.publishedAt),
  }
}

export function toCategory(id: string, data: DocumentData): Category {
  return {
    id,
    name: str(data.name, id),
    slug: str(data.slug, id),
    suit: isSuit(data.suit) ? data.suit : '🃏',
    order: typeof data.order === 'number' ? data.order : 0,
    // Categorías antiguas sin estos campos: como antes (igual que en firestore.rules)
    type: oneOf(CATEGORY_TYPES, data.type, 'blog'),
    audience: oneOf(AUDIENCES, data.audience, 'members'),
    whoPosts: oneOf(WHO_POSTS, data.whoPosts, 'admin'),
    review: data.review !== false,
    whoComments: oneOf(WHO_COMMENTS, data.whoComments, 'members'),
  }
}

export function toComment(id: string, data: DocumentData): Comment {
  return {
    id,
    authorId: str(data.authorId),
    authorName: str(data.authorName, 'Anónimo'),
    content: str(data.content),
    createdAt: date(data.createdAt),
  }
}

/** Fecha de referencia de un post para ordenar: publicación o, si no, creación */
export function postDate(post: Post): number {
  return (post.publishedAt ?? post.createdAt ?? new Date(0)).getTime()
}
