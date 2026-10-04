import type { Post, PostStatus } from '../types'

export interface PostFilters {
  category: string | null
  tag: string | null
  status: PostStatus | null
}

export function filterPosts(posts: Post[], { category, tag, status }: PostFilters): Post[] {
  return posts.filter(
    (post) =>
      (category === null || post.categoryId === category) &&
      (tag === null || post.tags.includes(tag)) &&
      (status === null || post.status === status),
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
