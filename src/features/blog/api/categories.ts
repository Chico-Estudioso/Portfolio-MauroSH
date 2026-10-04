import { collection, deleteDoc, doc, getDocs, setDoc } from 'firebase/firestore'
import { db } from '@/lib/firebase'
import type { Category } from '../types'
import { toCategory } from './converters'

export async function listCategories(): Promise<Category[]> {
  const snap = await getDocs(collection(db, 'categories'))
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
