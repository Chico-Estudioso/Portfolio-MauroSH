import { collectionGroup, getDocs, limit, query } from 'firebase/firestore'
import { toComment } from '@/features/blog/api/converters'
import type { Comment } from '@/features/blog/types'
import { db } from '@/lib/firebase'

export interface ModeratedComment extends Comment {
  postSlug: string
}

/**
 * Últimos comentarios de todo el blog (solo admin: regla collectionGroup).
 * Sin orderBy para no necesitar índices de collectionGroup; se ordena en cliente.
 */
export async function listRecentComments(max = 200): Promise<ModeratedComment[]> {
  const snap = await getDocs(query(collectionGroup(db, 'comments'), limit(max)))
  return snap.docs
    .map((d) => ({
      ...toComment(d.id, d.data()),
      postSlug: d.ref.parent.parent?.id ?? '',
    }))
    .sort((a, b) => (b.createdAt?.getTime() ?? 0) - (a.createdAt?.getTime() ?? 0))
}
