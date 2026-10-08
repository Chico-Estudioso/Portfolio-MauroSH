import type { Post, PostStatus } from '../types'

export interface PostFilters {
  category: string | null
  tag: string | null
  status: PostStatus | null
  /** Texto de la barra de búsqueda */
  query?: string | null
}

/** Minúsculas y sin tildes, para que «pokemon» encuentre «Pokémon» */
export function normalize(text: string): string {
  return text
    .normalize('NFD')
    .replace(/\p{Diacritic}/gu, '')
    .toLowerCase()
}

/** ¿Aparecen todas las palabras buscadas en el título, extracto, tags, autor, plataforma o texto? */
export function matchesQuery(post: Post, query: string): boolean {
  const words = normalize(query).split(/\s+/).filter(Boolean)
  if (words.length === 0) return true
  const haystack = normalize(
    [
      post.title,
      post.excerpt,
      post.tags.join(' '),
      post.authorName,
      post.review?.platform ?? '',
      post.content,
    ].join(' '),
  )
  return words.every((w) => haystack.includes(w))
}

export function filterPosts(
  posts: Post[],
  { category, tag, status, query = null }: PostFilters,
): Post[] {
  return posts.filter(
    (post) =>
      (category === null || post.categoryId === category) &&
      (tag === null || post.tags.includes(tag)) &&
      (status === null || post.status === status) &&
      (query === null || matchesQuery(post, query)),
  )
}

/** Tags usados en los posts, ordenados por uso (más usados primero) */
export function collectTags(posts: Post[]): string[] {
  const counts = new Map<string, number>()
  for (const post of posts) {
    for (const tag of post.tags) counts.set(tag, (counts.get(tag) ?? 0) + 1)
  }
  return [...counts.entries()]
    .sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0], 'es'))
    .map(([tag]) => tag)
}
