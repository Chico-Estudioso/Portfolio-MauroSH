import {
  collectionGroup,
  deleteDoc,
  doc,
  getDocs,
  limit,
  query,
  Timestamp,
} from 'firebase/firestore'
import { toComment, toReaction } from '@/features/blog/api/converters'
import type { Comment, Reaction } from '@/features/blog/types'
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

export interface ModeratedReaction extends Reaction {
  id: string
  postSlug: string
  createdAt: Date | null
}

/** Últimas reacciones de todo el blog (solo admin: regla collectionGroup) */
export async function listRecentReactions(max = 200): Promise<ModeratedReaction[]> {
  const snap = await getDocs(query(collectionGroup(db, 'reactions'), limit(max)))
  const out: ModeratedReaction[] = []
  for (const d of snap.docs) {
    const data = d.data()
    const reaction = toReaction(data)
    if (!reaction) continue
    const created: unknown = data.createdAt
    out.push({
      ...reaction,
      id: d.id,
      postSlug: d.ref.parent.parent?.id ?? '',
      createdAt: created instanceof Timestamp ? created.toDate() : null,
    })
  }
  return out.sort((a, b) => (b.createdAt?.getTime() ?? 0) - (a.createdAt?.getTime() ?? 0))
}

export async function deleteReaction(postSlug: string, id: string): Promise<void> {
  await deleteDoc(doc(db, 'posts', postSlug, 'reactions', id))
}
