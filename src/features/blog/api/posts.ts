import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
  writeBatch,
} from 'firebase/firestore'
import { db } from '@/lib/firebase'
import type { Post, PostInput } from '../types'
import { postDate, toPost } from './converters'

const postsCol = () => collection(db, 'posts')

function byDateDesc(a: Post, b: Post) {
  return postDate(b) - postDate(a)
}

interface ListOptions {
  /** Admin: todos los estados */
  all: boolean
  /** Para incluir las propuestas pendientes del propio usuario */
  uid?: string
}

/**
 * Los miembros solo pueden pedir posts publicados (las reglas lo exigen en la consulta),
 * más sus propias propuestas. Se ordena en cliente: el blog es pequeño y así no hay índices.
 */
export async function listPosts({ all, uid }: ListOptions): Promise<Post[]> {
  if (all) {
    const snap = await getDocs(postsCol())
    return snap.docs.map((d) => toPost(d.id, d.data())).sort(byDateDesc)
  }
  const queries = [getDocs(query(postsCol(), where('status', '==', 'published')))]
  if (uid) queries.push(getDocs(query(postsCol(), where('authorId', '==', uid))))
  const snaps = await Promise.all(queries)
  const bySlug = new Map<string, Post>()
  for (const snap of snaps) {
    for (const d of snap.docs) bySlug.set(d.id, toPost(d.id, d.data()))
  }
  return [...bySlug.values()].sort(byDateDesc)
}

export async function getPost(slug: string): Promise<Post | null> {
  const snap = await getDoc(doc(db, 'posts', slug))
  return snap.exists() ? toPost(snap.id, snap.data()) : null
}

export async function postExists(slug: string): Promise<boolean> {
  try {
    return (await getDoc(doc(db, 'posts', slug))).exists()
  } catch {
    // Sin permiso para leerlo (p. ej. borrador ajeno): existe
    return true
  }
}

interface Author {
  uid: string
  name: string
}

export async function createPost(input: PostInput, author: Author): Promise<void> {
  await setDoc(doc(db, 'posts', input.slug), {
    ...input,
    authorId: author.uid,
    authorName: author.name,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
    publishedAt: input.status === 'published' ? serverTimestamp() : null,
  })
}

/** Solo admin. El slug, el autor y la fecha de creación no cambian. */
export async function updatePost(existing: Post, input: PostInput): Promise<void> {
  const { slug: _slug, ...fields } = input
  const becomesPublished = input.status === 'published' && existing.publishedAt === null
  await updateDoc(doc(db, 'posts', existing.slug), {
    ...fields,
    updatedAt: serverTimestamp(),
    ...(becomesPublished ? { publishedAt: serverTimestamp() } : {}),
  })
}

/** Solo admin. Borra antes sus comentarios para no dejar huérfanos. */
export async function deletePost(slug: string): Promise<void> {
  const comments = await getDocs(collection(db, 'posts', slug, 'comments'))
  const batch = writeBatch(db)
  comments.docs.forEach((c) => {
    batch.delete(c.ref)
  })
  await batch.commit()
  await deleteDoc(doc(db, 'posts', slug))
}
