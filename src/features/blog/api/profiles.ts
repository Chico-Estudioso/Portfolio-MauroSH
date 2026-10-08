import {
  collection,
  doc,
  getDocs,
  onSnapshot,
  query,
  serverTimestamp,
  setDoc,
  where,
} from 'firebase/firestore'
import { db } from '@/lib/firebase'
import type { AvatarId, Post, PostStats, Profile } from '../types'
import { postDate, toPost, toPostStats, toProfile } from './converters'

/**
 * Perfil público de un miembro en tiempo real. Si aún no existe (nadie ha contado nada),
 * llega null.
 */
export function subscribeProfile(
  uid: string,
  onData: (profile: Profile | null) => void,
  onError: (error: Error) => void,
): () => void {
  return onSnapshot(
    doc(db, 'profiles', uid),
    (snap) => {
      onData(snap.exists() ? toProfile(uid, snap.data()) : null)
    },
    onError,
  )
}

/** Solo admin: todos los perfiles (para el panel) */
export function subscribeProfiles(
  onData: (profiles: Map<string, Profile>) => void,
  onError: (error: Error) => void,
): () => void {
  return onSnapshot(
    collection(db, 'profiles'),
    (snap) => {
      onData(new Map(snap.docs.map((d) => [d.id, toProfile(d.id, d.data())])))
    },
    onError,
  )
}

/** Solo admin: las medallas especiales de un miembro (las reglas no dejan tocar nada más) */
export async function setSpecialMedals(uid: string, medals: string[]): Promise<void> {
  await setDoc(doc(db, 'profiles', uid), { medals }, { merge: true })
}

/** Lo único que cada uno edita de su perfil (lo demás lo pone el servidor) */
export async function saveMyProfile(
  uid: string,
  edit: { avatar: AvatarId; bio: string },
): Promise<void> {
  await setDoc(
    doc(db, 'profiles', uid),
    { avatar: edit.avatar, bio: edit.bio, updatedAt: serverTimestamp() },
    { merge: true },
  )
}

/** Lo publicado por un miembro (un no VIP no ve lo VIP: las reglas exigen el filtro) */
export async function listAuthorPosts(uid: string, vip: boolean): Promise<Post[]> {
  const visible = vip ? [] : [where('vipOnly', '==', false)]
  const snap = await getDocs(
    query(
      collection(db, 'posts'),
      where('authorId', '==', uid),
      where('status', '==', 'published'),
      ...visible,
    ),
  )
  return snap.docs.map((d) => toPost(d.id, d.data())).sort((a, b) => postDate(b) - postDate(a))
}

/** Cuentas de todos los posts visibles (nº de respuestas, fichas, último movimiento) */
export async function listPostStats(vip: boolean): Promise<Map<string, PostStats>> {
  const visible = vip ? [] : [where('vipOnly', '==', false)]
  const snap = await getDocs(query(collection(db, 'postStats'), ...visible))
  return new Map(snap.docs.map((d) => [d.id, toPostStats(d.data())]))
}
