export const POST_STATUSES = ['draft', 'published', 'pending'] as const
export type PostStatus = (typeof POST_STATUSES)[number]

export const STATUS_LABEL: Record<PostStatus, string> = {
  draft: 'Borrador',
  published: 'Publicado',
  pending: 'Pendiente de revisión',
}

/** Atajos para el palo de una categoría; se puede poner cualquier otro emoji o símbolo */
export const SUITS = [
  '♠',
  '♥',
  '♦',
  '♣',
  '🃏',
  '🎮',
  '🎬',
  '📺',
  '📚',
  '🎵',
  '🎲',
  '⚔️',
  '🐉',
  '🏴‍☠️',
  '⛏️',
  '⚡',
  '💜',
  '💚',
  '🍥',
  '👾',
  '🕹️',
  '🧪',
  '💻',
  '🔥',
] as const
/** Cualquier emoji o símbolo corto (las reglas limitan a 16 caracteres) */
export type Suit = string
export const MAX_SUIT_LENGTH = 16

/** ¿Vale como palo? No vacío, corto y como mucho 2 «caracteres visibles» */
export function isValidSuit(value: string): boolean {
  const v = value.trim()
  if (v.length === 0 || v.length > MAX_SUIT_LENGTH) return false
  if (typeof Intl.Segmenter !== 'function') return true
  return [...new Intl.Segmenter('es', { granularity: 'grapheme' }).segment(v)].length <= 2
}

export const LIMITS = {
  title: 150,
  excerpt: 300,
  content: 50000,
  tags: 10,
  comment: 2000,
  categoryName: 50,
  platform: 60,
  bio: 160,
  coverBytes: 5 * 1024 * 1024,
} as const

/** Qué se publica en la categoría: posts del blog, fichas de reseña o hilos de foro */
export const CATEGORY_TYPES = ['blog', 'estanteria', 'foro'] as const
export type CategoryType = (typeof CATEGORY_TYPES)[number]
export const CATEGORY_TYPE_LABEL: Record<CategoryType, string> = {
  blog: 'Blog (posts)',
  estanteria: 'Estantería (fichas de reseña)',
  foro: 'Foro (hilos)',
}

/** Quién ve la categoría: 'vip' = no existe para los no VIP */
export const AUDIENCES = ['members', 'vip'] as const
export type Audience = (typeof AUDIENCES)[number]
export const AUDIENCE_LABEL: Record<Audience, string> = {
  members: 'Todos los miembros',
  vip: 'Solo VIP (invisible para el resto)',
}

export const WHO_POSTS = ['admin', 'vip', 'members'] as const
export type WhoPosts = (typeof WHO_POSTS)[number]
export const WHO_POSTS_LABEL: Record<WhoPosts, string> = {
  admin: 'Solo yo',
  vip: 'VIP',
  members: 'Todos los miembros',
}

export const WHO_COMMENTS = ['members', 'vip', 'nobody'] as const
export type WhoComments = (typeof WHO_COMMENTS)[number]
export const WHO_COMMENTS_LABEL: Record<WhoComments, string> = {
  members: 'Todos los miembros',
  vip: 'Solo VIP',
  nobody: 'Nadie (cerrados)',
}

/** Clase de publicación según el tipo de categoría */
export const POST_KINDS = ['post', 'review', 'thread'] as const
export type PostKind = (typeof POST_KINDS)[number]
export const KIND_FOR_TYPE: Record<CategoryType, PostKind> = {
  blog: 'post',
  estanteria: 'review',
  foro: 'thread',
}

/** Ficha de reseña (estanterías) */
export const PROGRESS = ['jugando', 'terminado', 'pendiente', 'abandonado'] as const
export type Progress = (typeof PROGRESS)[number]
export const PROGRESS_LABEL: Record<Progress, string> = {
  jugando: 'En marcha',
  terminado: 'Terminado',
  pendiente: 'Pendiente',
  abandonado: 'Abandonado',
}

export interface ReviewInfo {
  /** Nota de 1 a 10 */
  rating: number
  progress: Progress
  /** Plataforma, temporada… */
  platform: string
  /** Post largo relacionado (opinión), si lo hay */
  relatedSlug: string | null
}

export interface Category {
  id: string
  name: string
  slug: string
  suit: Suit
  order: number
  type: CategoryType
  audience: Audience
  whoPosts: WhoPosts
  /** Lo que publican los miembros queda pendiente de revisión */
  review: boolean
  whoComments: WhoComments
}

export interface Post {
  slug: string
  title: string
  content: string
  excerpt: string
  categoryId: string
  tags: string[]
  coverUrl: string | null
  authorId: string
  authorName: string
  status: PostStatus
  kind: PostKind
  /** Copiado de la categoría: solo lo ven los VIP */
  vipOnly: boolean
  /** Solo en fichas de estantería */
  review: ReviewInfo | null
  /** Hilos: fijado arriba / cerrado a respuestas (solo el admin los cambia) */
  pinned: boolean
  closed: boolean
  createdAt: Date | null
  updatedAt: Date | null
  publishedAt: Date | null
}

/** Lo que se edita en el formulario (el resto lo pone la capa de datos) */
export type PostInput = Pick<
  Post,
  | 'title'
  | 'slug'
  | 'content'
  | 'excerpt'
  | 'categoryId'
  | 'tags'
  | 'coverUrl'
  | 'status'
  | 'review'
>

export interface Comment {
  id: string
  authorId: string
  authorName: string
  content: string
  createdAt: Date | null
}

/** Fichas de reacción: una por persona y por cosa, cambiable */
export const CHIPS = ['🃏', '🔥', '💜', '😂', '🤯'] as const
export type Chip = (typeof CHIPS)[number]
export const CHIP_LABEL: Record<Chip, string> = {
  '🃏': 'Comodín',
  '🔥': 'Fuego',
  '💜': 'Me encanta',
  '😂': 'Me parto',
  '🤯': 'Me explota la cabeza',
}

export interface Reaction {
  uid: string
  /** 'post' o el id del comentario */
  target: string
  chip: Chip
}

/** Avatares pixel propios para el perfil (deben coincidir con firestore.rules) */
export const AVATAR_IDS = [
  'joker',
  'pico',
  'sombrero',
  'rayo',
  'ficha',
  'bloque',
  'corazon',
  'espada',
] as const
/** Avatares de serie */
export type BuiltinAvatarId = (typeof AVATAR_IDS)[number]
/** De serie o propio del admin ("a-xxxx") */
export type AvatarId = string

/** Cuentas de actividad: solo las escribe la Cloud Function (no se pueden trucar) */
export interface Stats {
  posts: number
  reviews: number
  threads: number
  comments: number
  reactionsGiven: number
  reactionsReceived: number
}

export interface Profile {
  uid: string
  displayName: string
  avatar: AvatarId
  bio: string
  vip: boolean
  joinedAt: Date | null
  /** Respuestas de otros en su hilo más animado */
  bestThread: number
  stats: Stats
  /** Medallas especiales dadas a mano por el admin (ids) */
  medals: string[]
}

/** Cuentas de un post (comentarios, fichas al post, último movimiento) */
export interface PostStats {
  comments: number
  reactions: number
  lastActivity: Date | null
}
