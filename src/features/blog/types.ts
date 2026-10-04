export const POST_STATUSES = ['draft', 'published', 'pending'] as const
export type PostStatus = (typeof POST_STATUSES)[number]

export const STATUS_LABEL: Record<PostStatus, string> = {
  draft: 'Borrador',
  published: 'Publicado',
  pending: 'Pendiente de revisión',
}

/** Palos de la baraja disponibles para las categorías (🃏 = Joker) */
export const SUITS = ['♠', '♥', '♦', '♣', '🃏'] as const
export type Suit = (typeof SUITS)[number]

export const LIMITS = {
  title: 150,
  excerpt: 300,
  content: 50000,
  tags: 10,
  comment: 2000,
  categoryName: 50,
  coverBytes: 5 * 1024 * 1024,
} as const

export interface Category {
  id: string
  name: string
  slug: string
  suit: Suit
  order: number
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
  createdAt: Date | null
  updatedAt: Date | null
  publishedAt: Date | null
}

/** Lo que se edita en el formulario (el resto lo pone la capa de datos) */
export type PostInput = Pick<
  Post,
  'title' | 'slug' | 'content' | 'excerpt' | 'categoryId' | 'tags' | 'coverUrl' | 'status'
>

export interface Comment {
  id: string
  authorId: string
  authorName: string
  content: string
  createdAt: Date | null
}

export interface BlogSettings {
  membersCanPost: boolean
}
