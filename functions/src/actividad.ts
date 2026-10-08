/**
 * Cuentas de actividad del blog para niveles y medallas. Escuchan Firestore y suman en
 * `profiles/{uid}.stats` y `postStats/{postId}`, que los clientes no pueden escribir.
 * Los disparadores pueden repetirse alguna vez (Firestore garantiza «al menos una»); para un
 * blog de amigos un desfase de una unidad no importa.
 */
import { initializeApp } from 'firebase-admin/app'
import { getAuth } from 'firebase-admin/auth'
import { FieldValue, getFirestore } from 'firebase-admin/firestore'
import { logger } from 'firebase-functions'
import { onDocumentWritten } from 'firebase-functions/v2/firestore'
import { changeOf, postDeltas, reactionDeltas, reactionTarget, type Delta } from './stats.js'

initializeApp()
const db = getFirestore()

/** Misma región que la base de datos; con una instancia sobra */
const OPCIONES = { region: 'europe-southwest1', maxInstances: 2, retry: false }

const profileRef = (uid: string) => db.collection('profiles').doc(uid)
const postStatsRef = (postId: string) => db.collection('postStats').doc(postId)

/** Crea el perfil público la primera vez, con el nombre de la cuenta (nunca el correo) */
async function seedProfile(uid: string): Promise<void> {
  const ref = profileRef(uid)
  const snap = await ref.get()
  // Puede existir ya con solo avatar y bio (si el miembro lo editó antes de que contara nada)
  if (typeof snap.get('displayName') === 'string') return
  let displayName = 'Miembro'
  let vip = false
  let joinedAt = new Date()
  try {
    const user = await getAuth().getUser(uid)
    const name = user.displayName?.trim() ?? ''
    if (name) displayName = name
    const role: unknown = user.customClaims?.role
    vip = role === 'admin' || role === 'memberEsp'
    joinedAt = new Date(user.metadata.creationTime)
  } catch (err) {
    logger.warn('No he podido leer la cuenta para crear el perfil.', { uid, error: String(err) })
  }
  await ref.set(
    {
      displayName,
      vip,
      joinedAt,
      ...(snap.exists ? {} : { avatar: 'joker', bio: '', bestThread: 0 }),
    },
    { merge: true },
  )
}

async function apply(deltas: Delta[]): Promise<void> {
  for (const d of deltas) {
    await seedProfile(d.uid)
    await profileRef(d.uid).set(
      { stats: { [d.field]: FieldValue.increment(d.by) }, updatedAt: FieldValue.serverTimestamp() },
      { merge: true },
    )
  }
}

/** Posts, fichas e hilos publicados de cada autor */
export const contarPublicacion = onDocumentWritten(
  { ...OPCIONES, document: 'posts/{postId}' },
  async (event) => {
    const before = event.data?.before.data()
    const after = event.data?.after.data()
    await apply(postDeltas(before, after))
    const stats = postStatsRef(event.params.postId)
    if (after) {
      await stats.set({ vipOnly: after.vipOnly === true }, { merge: true })
    } else {
      await stats.delete()
    }
  },
)

/** Comentarios de cada miembro y respuestas de cada hilo */
export const contarComentario = onDocumentWritten(
  { ...OPCIONES, document: 'posts/{postId}/comments/{commentId}' },
  async (event) => {
    const before = event.data?.before.data()
    const after = event.data?.after.data()
    const change = changeOf(Boolean(before), Boolean(after))
    if (change === 'updated') return
    const comment = (after ?? before) as Record<string, unknown>
    const commenter = typeof comment.authorId === 'string' ? comment.authorId : null
    if (!commenter) return
    const by = change === 'created' ? 1 : -1

    await seedProfile(commenter)
    await db.runTransaction(async (tx) => {
      const postSnap = await tx.get(db.collection('posts').doc(event.params.postId))
      const post = postSnap.data()
      const statsRef = postStatsRef(event.params.postId)
      const statsSnap = await tx.get(statsRef)
      const author = typeof post?.authorId === 'string' ? post.authorId : null
      const fromOther = author !== null && author !== commenter
      const others = Math.max(
        0,
        Number(statsSnap.get('repliesFromOthers') ?? 0) + (fromOther ? by : 0),
      )

      // Medalla de hilo con muchas respuestas: se guarda el mejor hilo del autor
      let authorProfile = null
      if (author && post?.kind === 'thread' && fromOther && by > 0) {
        authorProfile = await tx.get(profileRef(author))
      }

      tx.set(
        profileRef(commenter),
        { stats: { comments: FieldValue.increment(by) } },
        { merge: true },
      )
      if (postSnap.exists) {
        tx.set(
          statsRef,
          {
            vipOnly: post?.vipOnly === true,
            comments: FieldValue.increment(by),
            repliesFromOthers: others,
            ...(by > 0 ? { lastActivity: FieldValue.serverTimestamp() } : {}),
          },
          { merge: true },
        )
      }
      if (author && authorProfile && others > Number(authorProfile.get('bestThread') ?? 0)) {
        tx.set(profileRef(author), { bestThread: others }, { merge: true })
      }
    })
  },
)

/** Fichas de reacción dadas y recibidas */
export const contarReaccion = onDocumentWritten(
  { ...OPCIONES, document: 'posts/{postId}/reactions/{reactionId}' },
  async (event) => {
    const before = event.data?.before.data()
    const after = event.data?.after.data()
    const change = changeOf(Boolean(before), Boolean(after))
    if (change === 'updated') return
    const data = (after ?? before) as Record<string, unknown>
    const giver = typeof data.uid === 'string' ? data.uid : null
    const target = reactionTarget(data)
    if (!giver || !target) return

    const postRef = db.collection('posts').doc(event.params.postId)
    const targetSnap =
      target === 'post'
        ? await postRef.get()
        : await postRef.collection('comments').doc(target).get()
    const receiver = targetSnap.get('authorId') as unknown
    await apply(reactionDeltas(change, giver, typeof receiver === 'string' ? receiver : null))

    if (target === 'post' && targetSnap.exists) {
      await postStatsRef(event.params.postId).set(
        { reactions: FieldValue.increment(change === 'created' ? 1 : -1) },
        { merge: true },
      )
    }
  },
)

/** Copia al perfil público lo que otros miembros pueden ver de la cuenta (VIP sí, correo no) */
export const reflejarMiembro = onDocumentWritten(
  { ...OPCIONES, document: 'members/{uid}' },
  async (event) => {
    const after: Record<string, unknown> | undefined = event.data?.after.data()
    if (!after) return
    const uid = event.params.uid
    await seedProfile(uid)
    let vip = after.vip === true
    if (!vip) {
      try {
        const role: unknown = (await getAuth().getUser(uid)).customClaims?.role
        vip = role === 'admin' || role === 'memberEsp'
      } catch {
        // Cuenta borrada: se queda con lo que diga members
      }
    }
    await profileRef(uid).set({ vip }, { merge: true })
  },
)
