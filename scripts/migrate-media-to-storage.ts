/**
 * PREPARADO PARA CUANDO HAYA PLAN BLAZE (no ejecutar antes: sin Storage falla).
 *
 * Copia cada archivo de la colección `media` (Firestore, troceado en base64) a Firebase
 * Storage (`portfolio/media/<id>`) y sustituye las referencias "media:<id>" por la URL pública
 * de Storage en: profile/main (photoUrl, cvFile), projects.imageUrl, posts.coverUrl y
 * settings/seo.image. No borra nada de `media`: hazlo a mano cuando compruebes que todo va bien.
 *
 * Uso:
 *   npm run migrate:media -- --dry-run   # solo enseña qué haría
 *   npm run migrate:media
 */
import { randomUUID } from 'node:crypto'
import { parseArgs } from 'node:util'
import { applicationDefault, initializeApp } from 'firebase-admin/app'
import { getFirestore } from 'firebase-admin/firestore'
import { getStorage } from 'firebase-admin/storage'

const PROJECT_ID = 'portfolio-maurosh'
const BUCKET = 'portfolio-maurosh.firebasestorage.app'
const { values } = parseArgs({ options: { 'dry-run': { type: 'boolean', default: false } } })
const dryRun = values['dry-run']

initializeApp({ projectId: PROJECT_ID, credential: applicationDefault(), storageBucket: BUCKET })
const db = getFirestore()
const bucket = getStorage().bucket()

const urls = new Map<string, string>()

for (const media of (await db.collection('media').get()).docs) {
  const data = media.data()
  const chunks = await media.ref.collection('chunks').get()
  const base64 = chunks.docs
    .sort((a, b) => Number(a.id) - Number(b.id))
    .map((c) => String(c.data().data ?? ''))
    .join('')
  const path = `portfolio/media/${media.id}`
  const token = randomUUID()
  if (!dryRun) {
    await bucket.file(path).save(Buffer.from(base64, 'base64'), {
      contentType: String(data.mime),
      metadata: { metadata: { firebaseStorageDownloadTokens: token } },
    })
  }
  const url = `https://firebasestorage.googleapis.com/v0/b/${BUCKET}/o/${encodeURIComponent(path)}?alt=media&token=${token}`
  urls.set(`media:${media.id}`, url)
  console.log(`${dryRun ? '[simulación] ' : ''}${String(data.name)} -> ${path}`)
}

async function rewrite(path: string, fields: string[]) {
  const ref = db.doc(path)
  const data = (await ref.get()).data()
  if (!data) return
  const changes: Record<string, string> = {}
  for (const field of fields) {
    const value: unknown = data[field]
    if (typeof value === 'string' && urls.has(value)) changes[field] = urls.get(value) ?? value
  }
  if (Object.keys(changes).length === 0) return
  console.log(`${dryRun ? '[simulación] ' : ''}${path}: ${Object.keys(changes).join(', ')}`)
  if (!dryRun) await ref.update(changes)
}

await rewrite('profile/main', ['photoUrl', 'cvFile'])
await rewrite('settings/seo', ['image'])
for (const d of (await db.collection('projects').get()).docs)
  await rewrite(d.ref.path, ['imageUrl'])
for (const d of (await db.collection('posts').get()).docs) await rewrite(d.ref.path, ['coverUrl'])

console.log(`✔ ${String(urls.size)} archivos ${dryRun ? 'se migrarían' : 'migrados'}.`)
