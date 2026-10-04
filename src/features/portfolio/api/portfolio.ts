import {
  addDoc,
  collection,
  deleteDoc,
  doc,
  getDoc,
  onSnapshot,
  query,
  serverTimestamp,
  setDoc,
  where,
  writeBatch,
} from 'firebase/firestore'
import { db } from '@/lib/firebase'
import type {
  Item,
  ListFields,
  ListName,
  PrivateFields,
  PrivateProfile,
  Profile,
  ProfileFields,
  SectionId,
  SiteSettings,
} from '../types'
import { byOrder, toItem, toPrivate, toProfile, toSiteSettings } from './converters'

type Unsubscribe = () => void
type OnError = (error: Error) => void

/** Historial simple: lo comprueban las reglas (updatedBy = uid, updatedAt = servidor) */
const meta = (uid: string) => ({ updatedAt: serverTimestamp(), updatedBy: uid })

/**
 * Escucha una lista en tiempo real (los cambios se ven sin redeploy).
 * El público solo puede pedir lo visible; el admin pide todo. Se ordena en cliente.
 */
export function subscribeList<N extends ListName>(
  name: N,
  includeHidden: boolean,
  onData: (items: Item<N>[]) => void,
  onError: OnError,
): Unsubscribe {
  const col = collection(db, name)
  const q = includeHidden ? col : query(col, where('visible', '==', true))
  return onSnapshot(
    q,
    (snap) => {
      onData(
        snap.docs
          .map((d) => toItem(name, d.id, d.data({ serverTimestamps: 'estimate' })))
          .sort(byOrder),
      )
    },
    onError,
  )
}

/** Crea (id null) o reemplaza un elemento. Devuelve el id. */
export async function saveItem<N extends ListName>(
  name: N,
  id: string | null,
  fields: ListFields[N],
  position: { order: number; visible: boolean },
  uid: string,
): Promise<string> {
  const data = { ...fields, ...position, ...meta(uid) }
  if (id) {
    await setDoc(doc(db, name, id), data)
    return id
  }
  return (await addDoc(collection(db, name), data)).id
}

export async function setItemVisible(
  name: ListName,
  item: Item<ListName>,
  visible: boolean,
  uid: string,
) {
  const { id, updatedAt: _a, updatedBy: _b, ...rest } = item
  await setDoc(doc(db, name, id), { ...rest, visible, ...meta(uid) })
}

/** Guarda el nuevo orden (0..n) de una lista en un único batch */
export async function reorderItems<N extends ListName>(name: N, items: Item<N>[], uid: string) {
  const batch = writeBatch(db)
  items.forEach((item, index) => {
    const { id, updatedAt: _a, updatedBy: _b, ...rest } = item
    if (item.order !== index) batch.set(doc(db, name, id), { ...rest, order: index, ...meta(uid) })
  })
  await batch.commit()
}

export async function deleteItem(name: ListName, id: string) {
  await deleteDoc(doc(db, name, id))
}

export function subscribeProfile(
  onData: (profile: Profile | null) => void,
  onError: OnError,
): Unsubscribe {
  return onSnapshot(
    doc(db, 'profile', 'main'),
    (snap) => {
      onData(toProfile(snap.data({ serverTimestamps: 'estimate' })))
    },
    onError,
  )
}

export async function saveProfile(fields: ProfileFields, uid: string) {
  await setDoc(doc(db, 'profile', 'main'), { ...fields, ...meta(uid) })
}

/** Solo admin (las reglas lo impiden a cualquier otro) */
export async function getPrivateProfile(): Promise<PrivateProfile> {
  return toPrivate((await getDoc(doc(db, 'private', 'profile'))).data())
}

export async function savePrivateProfile(fields: PrivateFields, uid: string) {
  await setDoc(doc(db, 'private', 'profile'), { ...fields, ...meta(uid) })
}

export function subscribeSiteSettings(
  onData: (settings: SiteSettings) => void,
  onError: OnError,
): Unsubscribe {
  return onSnapshot(
    doc(db, 'settings', 'site'),
    (snap) => {
      onData(toSiteSettings(snap.data({ serverTimestamps: 'estimate' })))
    },
    onError,
  )
}

export async function saveHiddenSections(hiddenSections: SectionId[], uid: string) {
  await setDoc(doc(db, 'settings', 'site'), { hiddenSections, ...meta(uid) })
}
