import { collection, deleteDoc, doc, onSnapshot, serverTimestamp, setDoc } from 'firebase/firestore'
import { db } from '@/lib/firebase'
import type { Chip, Reaction } from '../types'
import { reactionId } from '../utils/reactions'
import { toReaction } from './converters'

/** Todas las fichas de un post (al post y a sus comentarios) en tiempo real: una sola consulta */
export function subscribeReactions(
  slug: string,
  onData: (reactions: Reaction[]) => void,
  onError: (error: Error) => void,
): () => void {
  return onSnapshot(
    collection(db, 'posts', slug, 'reactions'),
    (snap) => {
      onData(snap.docs.map((d) => toReaction(d.data())).filter((r): r is Reaction => r !== null))
    },
    onError,
  )
}

/** Pone o cambia mi ficha; con null la quita */
export async function setReaction(
  slug: string,
  uid: string,
  target: string,
  chip: Chip | null,
): Promise<void> {
  const ref = doc(db, 'posts', slug, 'reactions', reactionId(uid, target))
  if (chip === null) {
    await deleteDoc(ref)
    return
  }
  await setDoc(ref, { uid, target, chip, createdAt: serverTimestamp() })
}
