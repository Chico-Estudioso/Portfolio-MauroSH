import { postDate } from '../api/converters'
import type { Post, Progress } from '../types'

export type ShelfSort = 'fecha' | 'nota'

/** Fichas de una estantería: filtradas por estado y ordenadas por fecha o por nota */
export function arrangeShelf(posts: Post[], progress: Progress | null, sort: ShelfSort): Post[] {
  const reviews = posts.filter(
    (p) => p.review !== null && (progress === null || p.review.progress === progress),
  )
  return reviews.sort((a, b) =>
    sort === 'nota'
      ? (b.review?.rating ?? 0) - (a.review?.rating ?? 0) || postDate(b) - postDate(a)
      : postDate(b) - postDate(a),
  )
}

/** Hilos del foro: los fijados arriba y, dentro, los más recientes primero */
export function arrangeForum(posts: Post[]): Post[] {
  return [...posts].sort((a, b) => Number(b.pinned) - Number(a.pinned) || postDate(b) - postDate(a))
}
