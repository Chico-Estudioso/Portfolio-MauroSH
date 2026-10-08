import { Timestamp, type DocumentData } from 'firebase/firestore'
import {
  AUDIENCES,
  AVATAR_IDS,
  CHIPS,
  CATEGORY_TYPES,
  POST_KINDS,
  POST_STATUSES,
  PROGRESS,
  MAX_SUIT_LENGTH,
  WHO_COMMENTS,
  WHO_POSTS,
  type Category,
  type Comment,
  type PostStats,
  type Profile,
  type Reaction,
  type Stats,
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
  typeof value === 'string' && value.length > 0 && value.length <= MAX_SUIT_LENGTH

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

const count = (value: unknown): number =>
  typeof value === 'number' && Number.isFinite(value) ? Math.max(0, Math.round(value)) : 0

export function toReaction(data: DocumentData): Reaction | null {
  const chip: unknown = data.chip
  if (typeof data.uid !== 'string' || typeof data.target !== 'string') return null
  if (typeof chip !== 'string' || !(CHIPS as readonly string[]).includes(chip)) return null
  return { uid: data.uid, target: data.target, chip: chip as Reaction['chip'] }
}

function toStats(value: unknown): Stats {
  const s = typeof value === 'object' && value !== null ? (value as Record<string, unknown>) : {}
  return {
    posts: count(s.posts),
    reviews: count(s.reviews),
    threads: count(s.threads),
    comments: count(s.comments),
    reactionsGiven: count(s.reactionsGiven),
    reactionsReceived: count(s.reactionsReceived),
  }
}

export function toProfile(uid: string, data: DocumentData | undefined): Profile {
  const d = data ?? {}
  return {
    uid,
    displayName: str(d.displayName, 'Miembro'),
    // De serie o propio del admin (las reglas validan que exista)
    avatar:
      typeof d.avatar === 'string' && /^a-[a-z0-9]{4,30}$/.test(d.avatar)
        ? d.avatar
        : oneOf(AVATAR_IDS, d.avatar, 'joker'),
    bio: str(d.bio),
    vip: d.vip === true,
    joinedAt: date(d.joinedAt),
    bestThread: count(d.bestThread),
    stats: toStats(d.stats),
    medals: Array.isArray(d.medals)
      ? (d.medals as unknown[]).filter((m): m is string => typeof m === 'string')
      : [],
  }
}

export function toPostStats(data: DocumentData): PostStats {
  return {
    comments: count(data.comments),
    reactions: count(data.reactions),
    lastActivity: date(data.lastActivity),
  }
}
