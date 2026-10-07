import type { User } from 'firebase/auth'
import {
  collection,
  doc,
  getDoc,
  onSnapshot,
  serverTimestamp,
  setDoc,
  updateDoc,
  type DocumentData,
  type Unsubscribe,
} from 'firebase/firestore'
import { db } from '@/lib/firebase'

/**
 * Cuentas del blog secreto (members/{uid}). Nacen 'pending' y el admin las aprueba ('active')
 * o las banea ('banned'). La protección real está en firestore.rules.
 */
export const MEMBER_STATUSES = ['pending', 'active', 'banned'] as const
export type MemberStatus = (typeof MEMBER_STATUSES)[number]

export const MEMBER_STATUS_LABEL: Record<MemberStatus, string> = {
  pending: 'Pendiente',
  active: 'Aprobado',
  banned: 'Baneado',
}

export interface Member {
  uid: string
  displayName: string
  email: string
  status: MemberStatus
  vip: boolean
  createdAt: Date | null
}

function isStatus(value: unknown): value is MemberStatus {
  return typeof value === 'string' && (MEMBER_STATUSES as readonly string[]).includes(value)
}

export function toMember(uid: string, data: DocumentData): Member {
  const created: unknown = data.createdAt
  return {
    uid,
    displayName: typeof data.displayName === 'string' ? data.displayName : '',
    email: typeof data.email === 'string' ? data.email : '',
    status: isStatus(data.status) ? data.status : 'pending',
    vip: data.vip === true,
    createdAt:
      created && typeof (created as { toDate?: unknown }).toDate === 'function'
        ? (created as { toDate: () => Date }).toDate()
        : null,
  }
}

/** Crea el documento de la cuenta (pendiente) si aún no existe */
export async function ensureMember(user: User): Promise<void> {
  const ref = doc(db, 'members', user.uid)
  if ((await getDoc(ref)).exists()) return
  await setDoc(ref, {
    displayName: (user.displayName ?? '').slice(0, 100),
    email: (user.email ?? '').slice(0, 200),
    status: 'pending',
    vip: false,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
    updatedBy: user.uid,
  })
}

/** Estado de MI cuenta en tiempo real; null si aún no tiene documento */
export function subscribeMyMember(
  uid: string,
  onData: (member: Member | null) => void,
  onError: (error: Error) => void,
): Unsubscribe {
  return onSnapshot(
    doc(db, 'members', uid),
    (snap) => {
      onData(snap.exists() ? toMember(uid, snap.data()) : null)
    },
    onError,
  )
}

/** Todas las cuentas (solo admin) */
export function subscribeMembers(
  onData: (members: Member[]) => void,
  onError: (error: Error) => void,
): Unsubscribe {
  return onSnapshot(
    collection(db, 'members'),
    (snap) => {
      onData(snap.docs.map((d) => toMember(d.id, d.data({ serverTimestamps: 'estimate' }))))
    },
    onError,
  )
}

export async function updateMember(
  uid: string,
  changes: Partial<Pick<Member, 'status' | 'vip'>>,
  adminUid: string,
): Promise<void> {
  await updateDoc(doc(db, 'members', uid), {
    ...changes,
    updatedAt: serverTimestamp(),
    updatedBy: adminUid,
  })
}

/** Orden del panel: pendientes primero, luego aprobados, luego baneados; dentro, más nuevos antes */
export function sortMembers(members: Member[]): Member[] {
  const rank: Record<MemberStatus, number> = { pending: 0, active: 1, banned: 2 }
  return [...members].sort(
    (a, b) =>
      rank[a.status] - rank[b.status] ||
      (b.createdAt?.getTime() ?? 0) - (a.createdAt?.getTime() ?? 0),
  )
}
