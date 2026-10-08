import { collection, deleteDoc, doc, getDocs, query, setDoc, where } from 'firebase/firestore'
import { db } from '@/lib/firebase'
import type { Category } from '../types'
import { toCategory } from './converters'

/**
 * Los no VIP solo pueden pedir las categorías para todos (las reglas lo exigen en la
 * consulta): las VIP no existen para ellos.
 */
export async function listCategories(vip: boolean): Promise<Category[]> {
  const col = collection(db, 'categories')
  const snap = await getDocs(vip ? col : query(col, where('audience', '==', 'members')))
  return snap.docs
    .map((d) => toCategory(d.id, d.data()))
    .sort((a, b) => a.order - b.order || a.name.localeCompare(b.name, 'es'))
}

/** Solo admin. El id del documento es el slug. */
export async function saveCategory(category: Omit<Category, 'id'>): Promise<void> {
  await setDoc(doc(db, 'categories', category.slug), category)
}

export async function deleteCategory(id: string): Promise<void> {
  await deleteDoc(doc(db, 'categories', id))
}
