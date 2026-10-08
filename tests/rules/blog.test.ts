import {
  assertFails,
  assertSucceeds,
  type RulesTestEnvironment,
} from '@firebase/rules-unit-testing'
import {
  collection,
  collectionGroup,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  query,
  serverTimestamp,
  setDoc,
  Timestamp,
  updateDoc,
  where,
} from 'firebase/firestore'
import { afterAll, beforeAll, beforeEach, describe, it } from 'vitest'
import { createTestEnv } from './helpers.ts'

let testEnv: RulesTestEnvironment

const ADMIN = 'mauro'
const MEMBER = 'member'
const OTHER = 'otro'
const ESP = 'esp' // rol memberEsp = VIP
const VIPFLAG = 'vipFlag' // VIP marcado por el admin en members/{uid}.vip
const PENDING = 'pendiente'

const anon = () => testEnv.unauthenticatedContext().firestore()
const member = (uid = MEMBER) => testEnv.authenticatedContext(uid).firestore()
const memberEsp = () => testEnv.authenticatedContext(ESP, { role: 'memberEsp' }).firestore()
const vipFlag = () => testEnv.authenticatedContext(VIPFLAG).firestore()
const admin = () => testEnv.authenticatedContext(ADMIN, { role: 'admin' }).firestore()
const rolRaro = () => testEnv.authenticatedContext('raro', { role: 'jefe' }).firestore()

/** Firestore del contexto de test (API compat de rules-unit-testing) */
type Db = ReturnType<typeof anon>

const EPOCH = Timestamp.fromMillis(0)

interface Cat {
  type: 'blog' | 'estanteria' | 'foro'
  audience: 'members' | 'vip'
  whoPosts: 'admin' | 'vip' | 'members'
  review: boolean
  whoComments: 'members' | 'vip' | 'nobody'
}

const CATEGORIES: Record<string, Cat> = {
  anime: {
    type: 'blog',
    audience: 'members',
    whoPosts: 'admin',
    review: true,
    whoComments: 'members',
  },
  propuestas: {
    type: 'blog',
    audience: 'members',
    whoPosts: 'members',
    review: true,
    whoComments: 'members',
  },
  foro: {
    type: 'foro',
    audience: 'members',
    whoPosts: 'members',
    review: false,
    whoComments: 'members',
  },
  juegos: {
    type: 'estanteria',
    audience: 'members',
    whoPosts: 'vip',
    review: false,
    whoComments: 'members',
  },
  vip: { type: 'blog', audience: 'vip', whoPosts: 'vip', review: false, whoComments: 'vip' },
  cerrada: {
    type: 'blog',
    audience: 'members',
    whoPosts: 'admin',
    review: true,
    whoComments: 'nobody',
  },
  vipcomenta: {
    type: 'blog',
    audience: 'members',
    whoPosts: 'admin',
    review: true,
    whoComments: 'vip',
  },
}

const KIND = { blog: 'post', estanteria: 'review', foro: 'thread' } as const

function category(id: string) {
  const c = CATEGORIES[id]
  if (!c) throw new Error(id)
  return { name: id, slug: id, suit: '♠', order: 1, ...c }
}

/** Post válido tal y como lo escribe el cliente (timestamps del servidor) */
function newPost(
  slug: string,
  authorId: string,
  categoryId = 'anime',
  overrides: Record<string, unknown> = {},
) {
  const cat = CATEGORIES[categoryId]
  return {
    title: 'Título',
    slug,
    content: '# Hola',
    excerpt: 'Extracto',
    categoryId,
    tags: ['naruto'],
    coverUrl: null,
    authorId,
    authorName: 'Autor',
    status: 'draft',
    kind: cat ? KIND[cat.type] : 'post',
    vipOnly: cat?.audience === 'vip',
    review: cat?.type === 'estanteria' ? FICHA : null,
    pinned: false,
    closed: false,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
    publishedAt: null,
    ...overrides,
  }
}

const FICHA = { rating: 9, progress: 'terminado', platform: 'Switch', relatedSlug: null }

const published = { status: 'published', publishedAt: serverTimestamp() }
const pending = { status: 'pending' }

/** Post ya guardado (para sembrar con reglas desactivadas) */
function storedPost(slug: string, status: string, categoryId = 'anime', authorId = ADMIN) {
  return {
    ...newPost(slug, authorId, categoryId, { status }),
    createdAt: EPOCH,
    updatedAt: EPOCH,
    publishedAt: status === 'published' ? EPOCH : null,
  }
}

function comment(authorId: string, overrides: Record<string, unknown> = {}) {
  return {
    authorId,
    authorName: 'Alguien',
    content: '¡Buen post!',
    createdAt: serverTimestamp(),
    ...overrides,
  }
}

function memberDoc(uid: string, status = 'active', vip = false) {
  return {
    displayName: uid,
    email: `${uid}@ejemplo.com`,
    status,
    vip,
    createdAt: EPOCH,
    updatedAt: EPOCH,
    updatedBy: ADMIN,
  }
}

async function seed() {
  await testEnv.withSecurityRulesDisabled(async (context) => {
    const db = context.firestore()
    for (const uid of [MEMBER, OTHER, ESP]) await setDoc(doc(db, `members/${uid}`), memberDoc(uid))
    await setDoc(doc(db, `members/${VIPFLAG}`), memberDoc(VIPFLAG, 'active', true))
    await setDoc(doc(db, `members/${PENDING}`), memberDoc(PENDING, 'pending'))
    for (const id of Object.keys(CATEGORIES)) {
      await setDoc(doc(db, `categories/${id}`), category(id))
    }
    await setDoc(doc(db, 'posts/publicado'), storedPost('publicado', 'published'))
    await setDoc(doc(db, 'posts/borrador'), storedPost('borrador', 'draft'))
    await setDoc(
      doc(db, 'posts/propuesta'),
      storedPost('propuesta', 'pending', 'propuestas', MEMBER),
    )
    await setDoc(doc(db, 'posts/secreto'), storedPost('secreto', 'published', 'vip'))
    await setDoc(doc(db, 'posts/cerrado'), storedPost('cerrado', 'published', 'cerrada'))
    await setDoc(doc(db, 'posts/solovip'), storedPost('solovip', 'published', 'vipcomenta'))
    await setDoc(doc(db, 'posts/hilo-cerrado'), {
      ...storedPost('hilo-cerrado', 'published', 'foro', MEMBER),
      closed: true,
    })
    await setDoc(doc(db, 'posts/publicado/comments/c-member'), {
      ...comment(MEMBER),
      createdAt: EPOCH,
    })
    await setDoc(doc(db, 'posts/publicado/comments/c-otro'), {
      ...comment(OTHER),
      createdAt: EPOCH,
    })
    await setDoc(doc(db, 'posts/borrador/comments/c1'), { ...comment(ADMIN), createdAt: EPOCH })
    await setDoc(doc(db, 'posts/secreto/comments/c1'), { ...comment(ESP), createdAt: EPOCH })
  })
}

beforeAll(async () => {
  testEnv = await createTestEnv()
})

afterAll(async () => {
  await testEnv.cleanup()
})

beforeEach(async () => {
  await testEnv.clearFirestore()
  await seed()
})

/** Consulta de un no VIP: lo publicado y no VIP */
const publicQuery = (db: Db) =>
  query(collection(db, 'posts'), where('status', '==', 'published'), where('vipOnly', '==', false))
const vipQuery = (db: Db) => query(collection(db, 'posts'), where('status', '==', 'published'))

describe('posts: lectura', () => {
  it('sin sesión no se lee nada', async () => {
    await assertFails(getDoc(doc(anon(), 'posts/publicado')))
    await assertFails(getDocs(publicQuery(anon())))
  })

  it('un miembro aprobado lee lo publicado no VIP (doc y consulta filtrada)', async () => {
    await assertSucceeds(getDoc(doc(member(), 'posts/publicado')))
    await assertSucceeds(getDocs(publicQuery(member())))
  })

  it('un no VIP no ve nada VIP: ni el doc ni una consulta sin filtrar por vipOnly', async () => {
    await assertFails(getDoc(doc(member(), 'posts/secreto')))
    await assertFails(getDocs(vipQuery(member())))
  })

  it('los VIP (por rol o marcados por el admin) leen también lo VIP', async () => {
    await assertSucceeds(getDoc(doc(memberEsp(), 'posts/secreto')))
    await assertSucceeds(getDocs(vipQuery(memberEsp())))
    await assertSucceeds(getDoc(doc(vipFlag(), 'posts/secreto')))
    await assertSucceeds(getDocs(vipQuery(vipFlag())))
  })

  it('un pendiente o un rol desconocido no leen nada', async () => {
    await assertFails(getDoc(doc(member(PENDING), 'posts/publicado')))
    await assertFails(getDoc(doc(rolRaro(), 'posts/publicado')))
  })

  it('un miembro no lee borradores ni lista sin filtrar', async () => {
    await assertFails(getDoc(doc(member(), 'posts/borrador')))
    await assertFails(getDocs(collection(member(), 'posts')))
  })

  it('el autor lee su propuesta pendiente; otro miembro no', async () => {
    await assertSucceeds(getDoc(doc(member(), 'posts/propuesta')))
    await assertFails(getDoc(doc(member(OTHER), 'posts/propuesta')))
  })

  it('el admin lo lee todo', async () => {
    await assertSucceeds(getDoc(doc(admin(), 'posts/borrador')))
    await assertSucceeds(getDoc(doc(admin(), 'posts/secreto')))
    await assertSucceeds(getDocs(collection(admin(), 'posts')))
  })
})

describe('posts: escritura del admin', () => {
  it('crea en cualquier categoría y estado', async () => {
    await assertSucceeds(setDoc(doc(admin(), 'posts/nuevo'), newPost('nuevo', ADMIN)))
    await assertSucceeds(
      setDoc(doc(admin(), 'posts/nuevo-vip'), newPost('nuevo-vip', ADMIN, 'vip', published)),
    )
    await assertSucceeds(
      setDoc(doc(admin(), 'posts/ficha'), newPost('ficha', ADMIN, 'juegos', published)),
    )
  })

  it('la clase y la visibilidad tienen que coincidir con la categoría', async () => {
    await assertFails(
      setDoc(doc(admin(), 'posts/x'), newPost('x', ADMIN, 'vip', { vipOnly: false })),
    )
    await assertFails(
      setDoc(doc(admin(), 'posts/x'), newPost('x', ADMIN, 'anime', { vipOnly: true })),
    )
    await assertFails(
      setDoc(doc(admin(), 'posts/x'), newPost('x', ADMIN, 'foro', { kind: 'post' })),
    )
  })

  it('actualiza, aprueba y borra, sin cambiar autor ni fecha de creación', async () => {
    await assertSucceeds(
      updateDoc(doc(admin(), 'posts/propuesta'), {
        status: 'published',
        publishedAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      }),
    )
    await assertFails(
      updateDoc(doc(admin(), 'posts/propuesta'), { authorId: ADMIN, updatedAt: serverTimestamp() }),
    )
    await assertSucceeds(deleteDoc(doc(admin(), 'posts/borrador')))
  })

  describe('validación de campos', () => {
    const casos: [string, Record<string, unknown>][] = [
      ['slug distinto del id', { slug: 'otro' }],
      ['título vacío', { title: '' }],
      ['título demasiado largo', { title: 'x'.repeat(151) }],
      ['estado inventado', { status: 'secreto' }],
      ['categoría inexistente', { categoryId: 'no-existe' }],
      ['más de 10 tags', { tags: Array.from({ length: 11 }, (_, i) => `t${String(i)}`) }],
      ['coverUrl no string', { coverUrl: 42 }],
      ['campo extra', { hackeado: true }],
      ['updatedAt falso', { updatedAt: EPOCH }],
    ]
    it.each(casos)('rechaza: %s', async (_nombre, override) => {
      await assertFails(
        setDoc(doc(admin(), 'posts/nuevo'), newPost('nuevo', ADMIN, 'anime', override)),
      )
    })
  })
})

describe('posts: escritura de miembros según la categoría', () => {
  it('donde solo publica el admin, un miembro no puede', async () => {
    await assertFails(setDoc(doc(member(), 'posts/mio'), newPost('mio', MEMBER, 'anime', pending)))
  })

  it('con revisión: entra pendiente, nunca publicado ni borrador', async () => {
    await assertSucceeds(
      setDoc(doc(member(), 'posts/mio'), newPost('mio', MEMBER, 'propuestas', pending)),
    )
    await assertFails(
      setDoc(doc(member(), 'posts/mio2'), newPost('mio2', MEMBER, 'propuestas', published)),
    )
    await assertFails(setDoc(doc(member(), 'posts/mio3'), newPost('mio3', MEMBER, 'propuestas')))
  })

  it('sin revisión (foro): sale publicado al momento, nunca pendiente', async () => {
    await assertSucceeds(
      setDoc(doc(member(), 'posts/hilo'), newPost('hilo', MEMBER, 'foro', published)),
    )
    await assertFails(
      setDoc(doc(member(), 'posts/hilo2'), newPost('hilo2', MEMBER, 'foro', pending)),
    )
  })

  it('donde publican los VIP: los VIP sí, los demás no', async () => {
    await assertSucceeds(
      setDoc(doc(memberEsp(), 'posts/ficha'), newPost('ficha', ESP, 'juegos', published)),
    )
    await assertSucceeds(
      setDoc(doc(vipFlag(), 'posts/ficha2'), newPost('ficha2', VIPFLAG, 'juegos', published)),
    )
    await assertFails(
      setDoc(doc(member(), 'posts/ficha3'), newPost('ficha3', MEMBER, 'juegos', published)),
    )
  })

  it('un no VIP no publica en una categoría VIP; un pendiente en ninguna', async () => {
    await assertFails(setDoc(doc(member(), 'posts/v'), newPost('v', MEMBER, 'vip', published)))
    await assertFails(
      setDoc(doc(member(PENDING), 'posts/p'), newPost('p', PENDING, 'foro', published)),
    )
  })

  it('no se pisa un post existente, no se publica a nombre de otro, sin sesión tampoco', async () => {
    await assertFails(
      setDoc(doc(member(), 'posts/publicado'), newPost('publicado', MEMBER, 'foro', published)),
    )
    await assertFails(setDoc(doc(member(), 'posts/h'), newPost('h', OTHER, 'foro', published)))
    await assertFails(setDoc(doc(anon(), 'posts/h'), newPost('h', MEMBER, 'foro', published)))
  })

  it('un miembro no edita ni borra nada (ni lo suyo)', async () => {
    await assertFails(
      updateDoc(doc(member(), 'posts/propuesta'), { title: 'x', updatedAt: serverTimestamp() }),
    )
    await assertFails(deleteDoc(doc(member(), 'posts/propuesta')))
    await assertFails(deleteDoc(doc(member(), 'posts/publicado')))
  })
})

describe('comentarios según la categoría', () => {
  const comments = (db: Db, post = 'publicado') => collection(db, 'posts', post, 'comments')

  it('un miembro lee y comenta en lo publicado', async () => {
    await assertSucceeds(getDocs(comments(member())))
    await assertSucceeds(setDoc(doc(comments(member())), comment(MEMBER)))
  })

  it('sin sesión, en borradores o a nombre de otro, no', async () => {
    await assertFails(getDocs(comments(anon())))
    await assertFails(getDocs(comments(member(), 'borrador')))
    await assertSucceeds(getDocs(comments(admin(), 'borrador')))
    await assertFails(setDoc(doc(comments(member(), 'borrador')), comment(MEMBER)))
    await assertFails(setDoc(doc(comments(member())), comment(OTHER)))
  })

  it('en un post VIP solo leen y comentan los VIP', async () => {
    await assertFails(getDocs(comments(member(), 'secreto')))
    await assertFails(setDoc(doc(comments(member(), 'secreto')), comment(MEMBER)))
    await assertSucceeds(getDocs(comments(memberEsp(), 'secreto')))
    await assertSucceeds(setDoc(doc(comments(vipFlag(), 'secreto')), comment(VIPFLAG)))
  })

  it('con comentarios cerrados no comenta nadie salvo el admin', async () => {
    await assertFails(setDoc(doc(comments(member(), 'cerrado')), comment(MEMBER)))
    await assertFails(setDoc(doc(comments(memberEsp(), 'cerrado')), comment(ESP)))
    await assertSucceeds(setDoc(doc(comments(admin(), 'cerrado')), comment(ADMIN)))
  })

  it('con «solo VIP comentan», un miembro normal lee pero no comenta', async () => {
    await assertSucceeds(getDocs(comments(member(), 'solovip')))
    await assertFails(setDoc(doc(comments(member(), 'solovip')), comment(MEMBER)))
    await assertSucceeds(setDoc(doc(comments(memberEsp(), 'solovip')), comment(ESP)))
  })

  it('valida el contenido del comentario', async () => {
    await assertFails(setDoc(doc(comments(member())), comment(MEMBER, { content: '' })))
    await assertFails(
      setDoc(doc(comments(member())), comment(MEMBER, { content: 'x'.repeat(2001) })),
    )
    await assertFails(setDoc(doc(comments(member())), comment(MEMBER, { createdAt: EPOCH })))
    await assertFails(setDoc(doc(comments(member())), comment(MEMBER, { likes: 99 })))
  })

  it('nadie edita; cada uno borra el suyo y el admin cualquiera', async () => {
    await assertFails(
      updateDoc(doc(member(), 'posts/publicado/comments/c-member'), { content: 'x' }),
    )
    await assertSucceeds(deleteDoc(doc(member(), 'posts/publicado/comments/c-member')))
    await assertFails(deleteDoc(doc(member(), 'posts/publicado/comments/c-otro')))
    await assertSucceeds(deleteDoc(doc(admin(), 'posts/publicado/comments/c-otro')))
  })

  it('un pendiente no comenta', async () => {
    await assertFails(setDoc(doc(comments(member(PENDING))), comment(PENDING)))
  })
})

describe('fichas de estantería e hilos de foro', () => {
  const ficha = (overrides: Record<string, unknown>) =>
    newPost('ficha', ESP, 'juegos', { ...published, review: { ...FICHA, ...overrides } })

  it('una ficha válida se publica; con datos raros, no', async () => {
    await assertSucceeds(setDoc(doc(memberEsp(), 'posts/ficha'), ficha({})))
    await assertSucceeds(
      setDoc(doc(memberEsp(), 'posts/ficha2'), {
        ...ficha({ rating: 1, relatedSlug: 'mi-post' }),
        slug: 'ficha2',
      }),
    )
    await assertFails(setDoc(doc(memberEsp(), 'posts/ficha'), ficha({ rating: 11 })))
    await assertFails(setDoc(doc(memberEsp(), 'posts/ficha'), ficha({ rating: 0 })))
    await assertFails(setDoc(doc(memberEsp(), 'posts/ficha'), ficha({ rating: 7.5 })))
    await assertFails(setDoc(doc(memberEsp(), 'posts/ficha'), ficha({ progress: 'viendo' })))
    await assertFails(setDoc(doc(memberEsp(), 'posts/ficha'), ficha({ platform: 'x'.repeat(61) })))
    await assertFails(setDoc(doc(memberEsp(), 'posts/ficha'), ficha({ extra: true })))
  })

  it('una ficha necesita sus datos; un post normal no lleva ficha', async () => {
    await assertFails(
      setDoc(
        doc(memberEsp(), 'posts/ficha'),
        newPost('ficha', ESP, 'juegos', { ...published, review: null }),
      ),
    )
    await assertFails(
      setDoc(doc(admin(), 'posts/x'), newPost('x', ADMIN, 'anime', { review: FICHA })),
    )
  })

  it('un miembro no puede abrir un hilo ya fijado o cerrado', async () => {
    await assertFails(
      setDoc(
        doc(member(), 'posts/h'),
        newPost('h', MEMBER, 'foro', { ...published, pinned: true }),
      ),
    )
    await assertFails(
      setDoc(
        doc(member(), 'posts/h'),
        newPost('h', MEMBER, 'foro', { ...published, closed: true }),
      ),
    )
  })

  it('solo el admin fija o cierra hilos', async () => {
    await assertSucceeds(
      updateDoc(doc(admin(), 'posts/hilo-cerrado'), {
        pinned: true,
        closed: false,
        updatedAt: serverTimestamp(),
      }),
    )
    await assertFails(
      updateDoc(doc(member(), 'posts/hilo-cerrado'), {
        closed: false,
        updatedAt: serverTimestamp(),
      }),
    )
  })

  it('en un hilo cerrado no responde nadie salvo el admin', async () => {
    const respuestas = (db: Db) => collection(db, 'posts', 'hilo-cerrado', 'comments')
    await assertSucceeds(getDocs(respuestas(member())))
    await assertFails(setDoc(doc(respuestas(member())), comment(MEMBER)))
    await assertFails(setDoc(doc(respuestas(memberEsp())), comment(ESP)))
    await assertSucceeds(setDoc(doc(respuestas(admin())), comment(ADMIN)))
  })
})

describe('categorías', () => {
  const nueva = { ...category('anime'), name: 'Videojuegos', slug: 'videojuegos' }
  const visibles = (db: Db) =>
    query(collection(db, 'categories'), where('audience', '==', 'members'))

  it('un miembro lista las no VIP (filtrando) pero no las VIP', async () => {
    await assertSucceeds(getDocs(visibles(member())))
    await assertFails(getDocs(collection(member(), 'categories')))
    await assertFails(getDoc(doc(member(), 'categories/vip')))
  })

  it('un VIP las ve todas; sin sesión, ninguna', async () => {
    await assertSucceeds(getDocs(collection(memberEsp(), 'categories')))
    await assertFails(getDocs(visibles(anon())))
  })

  it('solo el admin las crea, edita y borra', async () => {
    await assertFails(setDoc(doc(member(), 'categories/videojuegos'), nueva))
    await assertFails(setDoc(doc(memberEsp(), 'categories/videojuegos'), nueva))
    await assertSucceeds(setDoc(doc(admin(), 'categories/videojuegos'), nueva))
    // Cualquier emoji como palo, también los compuestos
    await assertSucceeds(updateDoc(doc(admin(), 'categories/videojuegos'), { suit: '🏴‍☠️' }))
    await assertSucceeds(updateDoc(doc(admin(), 'categories/videojuegos'), { suit: '🎮' }))
    await assertSucceeds(updateDoc(doc(admin(), 'categories/anime'), { whoPosts: 'members' }))
    await assertSucceeds(deleteDoc(doc(admin(), 'categories/anime')))
  })

  const invalidas: [string, Record<string, unknown>][] = [
    ['palo vacío', { suit: '' }],
    ['palo larguísimo', { suit: 'x'.repeat(17) }],
    ['palo que no es texto', { suit: 7 }],
    ['slug distinto', { slug: 'otro' }],
    ['orden no entero', { order: 'uno' }],
    ['tipo inventado', { type: 'wiki' }],
    ['audiencia inventada', { audience: 'todos' }],
    ['quién publica inventado', { whoPosts: 'nadie' }],
    ['revisión no booleana', { review: 'sí' }],
    ['quién comenta inventado', { whoComments: 'admin' }],
    ['campo extra', { color: 'rojo' }],
  ]
  it.each(invalidas)('rechaza: %s', async (_n, override) => {
    await assertFails(setDoc(doc(admin(), 'categories/videojuegos'), { ...nueva, ...override }))
  })
})

describe('settings', () => {
  it('settings/blog ya no existe (los permisos van por categoría)', async () => {
    await assertFails(setDoc(doc(admin(), 'settings/blog'), { membersCanPost: true }))
    await assertFails(getDoc(doc(member(), 'settings/blog')))
  })
})

describe('reacciones con fichas', () => {
  const reaction = (uid: string, target = 'post', chip = '🔥') => ({
    uid,
    target,
    chip,
    createdAt: serverTimestamp(),
  })
  const ref = (db: Db, id: string, post = 'publicado') => doc(db, 'posts', post, 'reactions', id)

  it('un miembro reacciona al post y a un comentario, y cambia de ficha', async () => {
    await assertSucceeds(setDoc(ref(member(), MEMBER), reaction(MEMBER)))
    await assertSucceeds(setDoc(ref(member(), MEMBER), reaction(MEMBER, 'post', '💜')))
    await assertSucceeds(
      setDoc(ref(member(), `${MEMBER}_c-otro`), reaction(MEMBER, 'c-otro', '😂')),
    )
    await assertSucceeds(getDocs(collection(member(OTHER), 'posts', 'publicado', 'reactions')))
  })

  it('solo la suya: ni a nombre de otro ni con un id que no le toca', async () => {
    await assertFails(setDoc(ref(member(), OTHER), reaction(OTHER)))
    await assertFails(setDoc(ref(member(), OTHER), reaction(MEMBER)))
    await assertFails(setDoc(ref(member(), `${MEMBER}_c-otro`), reaction(MEMBER, 'post')))
    await assertFails(setDoc(ref(member(), `${MEMBER}_c-otro`), reaction(MEMBER, 'c-member')))
  })

  it('fichas válidas, comentario existente y nada de campos extra', async () => {
    await assertFails(setDoc(ref(member(), MEMBER), reaction(MEMBER, 'post', '💩')))
    await assertFails(setDoc(ref(member(), `${MEMBER}_nada`), reaction(MEMBER, 'nada')))
    await assertFails(setDoc(ref(member(), MEMBER), { ...reaction(MEMBER), puntos: 99 }))
    await assertFails(setDoc(ref(member(), MEMBER), { ...reaction(MEMBER), createdAt: EPOCH }))
  })

  it('sin sesión, pendiente, en un borrador o en lo VIP siendo no VIP, no', async () => {
    await assertFails(setDoc(ref(anon(), 'x'), reaction('x')))
    await assertFails(setDoc(ref(member(PENDING), PENDING), reaction(PENDING)))
    await assertFails(setDoc(ref(member(), MEMBER, 'borrador'), reaction(MEMBER)))
    await assertFails(setDoc(ref(member(), MEMBER, 'secreto'), reaction(MEMBER)))
    await assertFails(getDocs(collection(member(), 'posts', 'secreto', 'reactions')))
    await assertSucceeds(setDoc(ref(memberEsp(), ESP, 'secreto'), reaction(ESP)))
  })

  it('cada uno quita la suya; el admin cualquiera', async () => {
    await assertSucceeds(setDoc(ref(member(), MEMBER), reaction(MEMBER)))
    await assertFails(deleteDoc(ref(member(OTHER), MEMBER)))
    await assertSucceeds(deleteDoc(ref(member(), MEMBER)))
    await assertSucceeds(setDoc(ref(member(OTHER), OTHER), reaction(OTHER)))
    await assertSucceeds(deleteDoc(ref(admin(), OTHER)))
  })
})

describe('perfiles y cuentas', () => {
  const edit = (overrides: Record<string, unknown> = {}) => ({
    avatar: 'pico',
    bio: 'Me gusta el Minecraft',
    updatedAt: serverTimestamp(),
    ...overrides,
  })

  beforeEach(async () => {
    await testEnv.withSecurityRulesDisabled(async (context) => {
      const db = context.firestore()
      await setDoc(doc(db, `profiles/${OTHER}`), {
        displayName: 'Otro',
        avatar: 'joker',
        bio: '',
        vip: false,
        bestThread: 0,
        stats: { comments: 3 },
      })
      await setDoc(doc(db, 'postStats/publicado'), { vipOnly: false, comments: 2 })
      await setDoc(doc(db, 'postStats/secreto'), { vipOnly: true, comments: 1 })
    })
  })

  it('los miembros aprobados leen perfiles; sin sesión o pendiente, no', async () => {
    await assertSucceeds(getDoc(doc(member(), `profiles/${OTHER}`)))
    await assertFails(getDoc(doc(anon(), `profiles/${OTHER}`)))
    await assertFails(getDoc(doc(member(PENDING), `profiles/${OTHER}`)))
  })

  it('cada uno crea y edita solo su avatar y su bio', async () => {
    await assertSucceeds(setDoc(doc(member(), `profiles/${MEMBER}`), edit()))
    await assertSucceeds(updateDoc(doc(member(OTHER), `profiles/${OTHER}`), edit({ bio: 'Hola' })))
    await assertFails(setDoc(doc(member(), `profiles/${OTHER}`), edit()))
    await assertFails(setDoc(doc(member(PENDING), `profiles/${PENDING}`), edit()))
  })

  it('nadie se pone stats, VIP, nombre ni medallas', async () => {
    await assertFails(setDoc(doc(member(), `profiles/${MEMBER}`), edit({ stats: { posts: 999 } })))
    await assertFails(updateDoc(doc(member(OTHER), `profiles/${OTHER}`), { 'stats.comments': 999 }))
    await assertFails(updateDoc(doc(member(OTHER), `profiles/${OTHER}`), { vip: true }))
    await assertFails(
      updateDoc(doc(member(OTHER), `profiles/${OTHER}`), edit({ displayName: 'Mauro' })),
    )
    await assertFails(updateDoc(doc(member(OTHER), `profiles/${OTHER}`), { bestThread: 50 }))
  })

  it('avatar de la lista y bio corta', async () => {
    await assertFails(setDoc(doc(member(), `profiles/${MEMBER}`), edit({ avatar: 'pikachu' })))
    await assertFails(setDoc(doc(member(), `profiles/${MEMBER}`), edit({ bio: 'x'.repeat(161) })))
  })

  it('postStats: se leen según la visibilidad del post y no las escribe nadie', async () => {
    await assertSucceeds(getDoc(doc(member(), 'postStats/publicado')))
    await assertFails(getDoc(doc(member(), 'postStats/secreto')))
    await assertSucceeds(
      getDocs(query(collection(member(), 'postStats'), where('vipOnly', '==', false))),
    )
    await assertFails(getDocs(collection(member(), 'postStats')))
    await assertSucceeds(getDocs(collection(vipFlag(), 'postStats')))
    await assertFails(setDoc(doc(admin(), 'postStats/publicado'), { comments: 100 }))
    await assertFails(setDoc(doc(member(), 'postStats/publicado'), { comments: 100 }))
  })
})

describe('panel del blog (6d)', () => {
  beforeEach(async () => {
    await testEnv.withSecurityRulesDisabled(async (context) => {
      const db = context.firestore()
      await setDoc(doc(db, `profiles/${OTHER}`), { displayName: 'Otro', avatar: 'joker', bio: '' })
      await setDoc(doc(db, `posts/publicado/reactions/${OTHER}`), {
        uid: OTHER,
        target: 'post',
        chip: '🔥',
        createdAt: EPOCH,
      })
    })
  })

  it('solo el admin da medallas especiales, y solo toca ese campo', async () => {
    await assertSucceeds(updateDoc(doc(admin(), `profiles/${OTHER}`), { medals: ['leyenda'] }))
    await assertSucceeds(setDoc(doc(admin(), `profiles/${MEMBER}`), { medals: ['cazabugs'] }))
    await assertFails(updateDoc(doc(admin(), `profiles/${OTHER}`), { medals: 'leyenda' }))
    await assertFails(
      updateDoc(doc(admin(), `profiles/${OTHER}`), { medals: [], displayName: 'X' }),
    )
    await assertFails(updateDoc(doc(member(OTHER), `profiles/${OTHER}`), { medals: ['leyenda'] }))
  })

  it('el admin lista todas las reacciones; un miembro no', async () => {
    await assertSucceeds(getDocs(collectionGroup(admin(), 'reactions')))
    await assertFails(getDocs(collectionGroup(member(), 'reactions')))
  })
})

describe('arte propio (settings/arte)', () => {
  const arte = (avatarIds: string[] = ['a-gato01']) => ({
    slots: { 'joker-cara': { src: 'media:abc', pixel: true } },
    avatars: avatarIds.map((id) => ({ id, label: 'Gato', src: 'media:def', pixel: false })),
    avatarIds,
    updatedAt: serverTimestamp(),
    updatedBy: ADMIN,
  })

  it('solo el admin lo escribe; lo leen los miembros, no los de fuera', async () => {
    await assertSucceeds(setDoc(doc(admin(), 'settings/arte'), arte()))
    await assertFails(setDoc(doc(member(), 'settings/arte'), { ...arte(), updatedBy: MEMBER }))
    await assertSucceeds(getDoc(doc(member(), 'settings/arte')))
    await assertFails(getDoc(doc(anon(), 'settings/arte')))
    await assertFails(getDoc(doc(member(PENDING), 'settings/arte')))
  })

  it('valida la forma: ids y avatares cuadran, sin campos extra', async () => {
    await assertFails(setDoc(doc(admin(), 'settings/arte'), { ...arte(), avatarIds: [] }))
    await assertFails(setDoc(doc(admin(), 'settings/arte'), { ...arte(), otra: 1 }))
  })

  it('un miembro elige un avatar propio solo si existe', async () => {
    await testEnv.withSecurityRulesDisabled(async (context) => {
      await setDoc(doc(context.firestore(), 'settings/arte'), { ...arte(), updatedAt: EPOCH })
    })
    const edit = (avatar: string) => ({ avatar, bio: '', updatedAt: serverTimestamp() })
    await assertSucceeds(setDoc(doc(member(), `profiles/${MEMBER}`), edit('a-gato01')))
    await assertFails(setDoc(doc(member(OTHER), `profiles/${OTHER}`), edit('a-perro01')))
    await assertFails(setDoc(doc(member(OTHER), `profiles/${OTHER}`), edit('../hack')))
    await assertSucceeds(setDoc(doc(member(OTHER), `profiles/${OTHER}`), edit('rayo')))
  })
})
