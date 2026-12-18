import { doc, getDoc, setDoc } from 'firebase/firestore'
import { db } from '@/lib/firebase'
import { LISTAPP_PAYLOAD_LIMIT } from '../types'

export interface ListAppCloudData {
  payload: string
  updatedAt: number
}

const listAppDoc = (uid: string) => doc(db, 'listapp', uid)

/** Lee la copia en la nube del usuario. Devuelve null si todavía no ha activado ListApp. */
export async function loadListAppData(uid: string): Promise<ListAppCloudData | null> {
  const snap = await getDoc(listAppDoc(uid))
  if (!snap.exists()) return null
  const data = snap.data()
  const payload = typeof data.payload === 'string' ? data.payload : ''
  const updatedAt = typeof data.updatedAt === 'number' ? data.updatedAt : 0
  return { payload, updatedAt }
}

/**
 * Guarda la copia en la nube. El documento solo lleva los campos que permiten las reglas
 * (`uid`, `payload`, `updatedAt`, `updatedBy`).
 */
export async function saveListAppData(
  uid: string,
  payload: string,
  updatedAt = Date.now(),
): Promise<number> {
  if (new TextEncoder().encode(payload).length > LISTAPP_PAYLOAD_LIMIT) {
    throw new Error(
      'Los datos de ListApp ocupan demasiado para guardarlos en la nube (máximo 800 KB).',
    )
  }
  await setDoc(listAppDoc(uid), {
    uid,
    payload,
    updatedAt,
    updatedBy: uid,
  })
  return updatedAt
}
