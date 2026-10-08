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
import { KIND_FOR_TYPE, type Category, type Post, type PostInput } from '../types'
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
  /** Los no VIP deben filtrar por vipOnly == false (las reglas lo exigen) */
  vip: boolean
}

/**
 * Los miembros solo pueden pedir posts publicados (las reglas lo exigen en la consulta),
 * más sus propias propuestas. Se ordena en cliente: el blog es pequeño y así no hay índices.
 */
export async function listPosts({ all, uid, vip }: ListOptions): Promise<Post[]> {
  if (all) {
    const snap = await getDocs(postsCol())
    return snap.docs.map((d) => toPost(d.id, d.data())).sort(byDateDesc)
  }
  const visible = vip ? [] : [where('vipOnly', '==', false)]
  const queries = [getDocs(query(postsCol(), where('status', '==', 'published'), ...visible))]
  if (uid) queries.push(getDocs(query(postsCol(), where('authorId', '==', uid), ...visible)))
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

/** Solo admin: los miembros no pueden leer posts que no sean publicados o suyos. */
export async function postExists(slug: string): Promise<boolean> {
  return (await getDoc(doc(db, 'posts', slug))).exists()
}

interface Author {
  uid: string
  name: string
}

/** La clase (post, ficha, hilo) y la visibilidad VIP salen de la categoría */
export async function createPost(
  input: PostInput,
  author: Author,
  category: Category,
): Promise<void> {
  await setDoc(doc(db, 'posts', input.slug), {
    ...input,
    kind: KIND_FOR_TYPE[category.type],
    vipOnly: category.audience === 'vip',
    review: category.type === 'estanteria' ? input.review : null,
    pinned: false,
    closed: false,
    authorId: author.uid,
    authorName: author.name,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
    publishedAt: input.status === 'published' ? serverTimestamp() : null,
  })
}

/** Solo admin. El slug, el autor y la fecha de creación no cambian. */
export async function updatePost(
  existing: Post,
  input: PostInput,
  category: Category,
): Promise<void> {
  const { slug: _slug, ...fields } = input
  const becomesPublished = input.status === 'published' && existing.publishedAt === null
  await updateDoc(doc(db, 'posts', existing.slug), {
    ...fields,
    kind: KIND_FOR_TYPE[category.type],
    vipOnly: category.audience === 'vip',
    review: category.type === 'estanteria' ? input.review : null,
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

/** Solo admin: fijar un hilo arriba o cerrarlo a nuevas respuestas */
export async function setThreadFlags(
  slug: string,
  flags: Partial<Pick<Post, 'pinned' | 'closed'>>,
): Promise<void> {
  await updateDoc(doc(db, 'posts', slug), { ...flags, updatedAt: serverTimestamp() })
}

/** Solo admin: aprueba una propuesta pendiente (sale publicada con fecha de ahora) */
export async function approvePost(slug: string): Promise<void> {
  await updateDoc(doc(db, 'posts', slug), {
    status: 'published',
    publishedAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  })
}
