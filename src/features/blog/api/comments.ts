import {
  addDoc,
  collection,
  deleteDoc,
  doc,
  onSnapshot,
  orderBy,
  query,
  serverTimestamp,
} from 'firebase/firestore'
import { db } from '@/lib/firebase'
import type { Comment } from '../types'
import { toComment } from './converters'

const commentsCol = (slug: string) => collection(db, 'posts', slug, 'comments')

/** Escucha los comentarios en tiempo real. Devuelve la función para dejar de escuchar. */
export function subscribeComments(
  slug: string,
  onData: (comments: Comment[]) => void,
  onError: (error: Error) => void,
): () => void {
  return onSnapshot(
    query(commentsCol(slug), orderBy('createdAt', 'asc')),
    { includeMetadataChanges: false },
    (snap) => {
      onData(snap.docs.map((d) => toComment(d.id, d.data({ serverTimestamps: 'estimate' }))))
    },
    onError,
  )
}

export async function addComment(
  slug: string,
  author: { uid: string; name: string },
  content: string,
): Promise<void> {
  await addDoc(commentsCol(slug), {
    authorId: author.uid,
    authorName: author.name,
    content,
    createdAt: serverTimestamp(),
  })
}

export async function deleteComment(slug: string, commentId: string): Promise<void> {
  await deleteDoc(doc(db, 'posts', slug, 'comments', commentId))
}
