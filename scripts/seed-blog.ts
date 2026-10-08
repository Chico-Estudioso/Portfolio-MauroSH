/**
 * Datos de EJEMPLO para el blog en el emulador. Nunca toca producción.
 *
 * Uso (con `npm run emulators` arrancado en otra terminal):
 *   npm run seed:blog
 */
import { initializeApp } from 'firebase-admin/app'
import { FieldValue, getFirestore, Timestamp } from 'firebase-admin/firestore'

const EMULATOR_HOST = '127.0.0.1:8080'

process.env.FIRESTORE_EMULATOR_HOST ??= EMULATOR_HOST
if (!process.env.FIRESTORE_EMULATOR_HOST.startsWith('127.0.0.1')) {
  console.error('✖ Este script solo funciona contra el emulador local.')
  process.exit(1)
}

initializeApp({ projectId: 'portfolio-maurosh' })
const db = getFirestore()

const categories = [
  { slug: 'ejemplo-anime', name: 'Anime (ejemplo)', suit: '♠', order: 1 },
  { slug: 'ejemplo-videojuegos', name: 'Videojuegos (ejemplo)', suit: '♥', order: 2 },
  { slug: 'ejemplo-codigo', name: 'Código (ejemplo)', suit: '♦', order: 3 },
  { slug: 'ejemplo-random', name: 'Random (ejemplo)', suit: '♣', order: 4 },
]

const day = (n: number) => Timestamp.fromDate(new Date(Date.UTC(2026, 0, n, 10)))

const posts = [
  {
    slug: 'post-de-ejemplo-1',
    title: 'Post de ejemplo: bienvenida a la mesa',
    categoryId: 'ejemplo-random',
    tags: ['ejemplo', 'bienvenida'],
    status: 'published',
    date: day(3),
    content:
      '## Esto es un post de ejemplo\n\nGenerado por `scripts/seed-blog.ts` para probar el blog en local.\n\n- Markdown con **negrita**, _cursiva_ y [enlaces](https://example.com)\n- Listas de tareas:\n  - [x] Hecho\n  - [ ] Pendiente\n\n> Cita de ejemplo.\n\n```ts\nconst carta = "🃏"\n```',
  },
  {
    slug: 'post-de-ejemplo-2',
    title: 'Post de ejemplo con tags',
    categoryId: 'ejemplo-anime',
    tags: ['ejemplo', 'tags'],
    status: 'published',
    date: day(2),
    content: 'Otro post de ejemplo para ver la rejilla de cartas y los filtros por tag.',
  },
  {
    slug: 'borrador-de-ejemplo',
    title: 'Borrador de ejemplo',
    categoryId: 'ejemplo-codigo',
    tags: ['ejemplo'],
    status: 'draft',
    date: day(1),
    content: 'Solo lo ve el admin.',
  },
]

// Permisos de ejemplo: por defecto, blog donde solo publica el admin. «Random» es un foro abierto.
const PERMISOS = {
  type: 'blog',
  audience: 'members',
  whoPosts: 'admin',
  review: true,
  whoComments: 'members',
}
const PERMISOS_POR_CATEGORIA: Record<string, Partial<typeof PERMISOS>> = {
  'ejemplo-random': { type: 'foro', whoPosts: 'members', review: false },
}
const kindOf = (categoryId: string) => {
  const type = PERMISOS_POR_CATEGORIA[categoryId]?.type ?? 'blog'
  return type === 'foro' ? 'thread' : type === 'estanteria' ? 'review' : 'post'
}

const batch = db.batch()
for (const c of categories) {
  batch.set(db.doc(`categories/${c.slug}`), {
    ...c,
    ...PERMISOS,
    ...PERMISOS_POR_CATEGORIA[c.slug],
  })
}
for (const p of posts) {
  batch.set(db.doc(`posts/${p.slug}`), {
    title: p.title,
    slug: p.slug,
    content: p.content,
    excerpt: 'Contenido de ejemplo generado para el emulador.',
    categoryId: p.categoryId,
    tags: p.tags,
    coverUrl: null,
    authorId: 'seed',
    authorName: 'Ejemplo',
    status: p.status,
    kind: kindOf(p.categoryId),
    vipOnly: false,
    createdAt: p.date,
    updatedAt: p.date,
    publishedAt: p.status === 'published' ? p.date : null,
  })
}
batch.set(db.doc('posts/post-de-ejemplo-1/comments/ejemplo'), {
  authorId: 'seed',
  authorName: 'Ejemplo',
  content: 'Comentario de ejemplo.',
  createdAt: FieldValue.serverTimestamp(),
})
await batch.commit()

console.log(
  `✔ Emulador sembrado: ${String(categories.length)} categorías y ${String(posts.length)} posts de ejemplo.`,
)
