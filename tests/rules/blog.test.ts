import {
  assertFails,
  assertSucceeds,
  type RulesTestEnvironment,
} from '@firebase/rules-unit-testing'
import {
  collection,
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

const anon = () => testEnv.unauthenticatedContext().firestore()
const member = (uid = MEMBER) => testEnv.authenticatedContext(uid).firestore()
const memberEsp = () => testEnv.authenticatedContext('esp', { role: 'memberEsp' }).firestore()
const admin = () => testEnv.authenticatedContext(ADMIN, { role: 'admin' }).firestore()
const rolRaro = () => testEnv.authenticatedContext('raro', { role: 'jefe' }).firestore()

/** Firestore del contexto de test (API compat de rules-unit-testing) */
type Db = ReturnType<typeof anon>

const EPOCH = Timestamp.fromMillis(0)

/** Post válido tal y como lo escribe el cliente (timestamps del servidor) */
function newPost(slug: string, authorId: string, overrides: Record<string, unknown> = {}) {
  return {
    title: 'Título',
    slug,
    content: '# Hola',
    excerpt: 'Extracto',
    categoryId: 'anime',
    tags: ['naruto'],
    coverUrl: null,
    authorId,
    authorName: 'Autor',
    status: 'draft',
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
    publishedAt: null,
    ...overrides,
  }
}

/** Post ya guardado (para sembrar con reglas desactivadas) */
function storedPost(slug: string, status: string, authorId = ADMIN) {
  return { ...newPost(slug, authorId, { status }), createdAt: EPOCH, updatedAt: EPOCH }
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

function activeMember(uid: string) {
  return {
    displayName: uid,
    email: `${uid}@ejemplo.com`,
    status: 'active',
    vip: false,
    createdAt: EPOCH,
    updatedAt: EPOCH,
    updatedBy: ADMIN,
  }
}

async function seed(membersCanPost: boolean | null) {
  await testEnv.withSecurityRulesDisabled(async (context) => {
    const db = context.firestore()
    // Cuentas aprobadas por el admin (las pendientes y baneadas se prueban en members.test.ts)
    for (const uid of [MEMBER, OTHER, 'esp']) {
      await setDoc(doc(db, `members/${uid}`), activeMember(uid))
    }
    await setDoc(doc(db, 'categories/anime'), { name: 'Anime', slug: 'anime', suit: '♠', order: 1 })
    await setDoc(doc(db, 'posts/publicado'), storedPost('publicado', 'published'))
    await setDoc(doc(db, 'posts/borrador'), storedPost('borrador', 'draft'))
    await setDoc(doc(db, 'posts/propuesta'), storedPost('propuesta', 'pending', MEMBER))
    await setDoc(doc(db, 'posts/publicado/comments/c-member'), {
      ...comment(MEMBER),
      createdAt: EPOCH,
    })
    await setDoc(doc(db, 'posts/publicado/comments/c-otro'), {
      ...comment(OTHER),
      createdAt: EPOCH,
    })
    await setDoc(doc(db, 'posts/borrador/comments/c1'), { ...comment(ADMIN), createdAt: EPOCH })
    if (membersCanPost !== null) await setDoc(doc(db, 'settings/blog'), { membersCanPost })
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
  await seed(false)
})

const publishedQuery = (db: Db) =>
  query(collection(db, 'posts'), where('status', '==', 'published'))

describe('posts: lectura', () => {
  it('sin sesión no se lee nada, ni lo publicado', async () => {
    await assertFails(getDoc(doc(anon(), 'posts/publicado')))
    await assertFails(getDocs(publishedQuery(anon())))
  })

  it('un member lee lo publicado (doc y consulta filtrada)', async () => {
    await assertSucceeds(getDoc(doc(member(), 'posts/publicado')))
    await assertSucceeds(getDocs(publishedQuery(member())))
  })

  it('memberEsp también lee lo publicado', async () => {
    await assertSucceeds(getDocs(publishedQuery(memberEsp())))
  })

  it('un rol desconocido no lee nada', async () => {
    await assertFails(getDoc(doc(rolRaro(), 'posts/publicado')))
  })

  it('un member no lee borradores ni listar sin filtrar', async () => {
    await assertFails(getDoc(doc(member(), 'posts/borrador')))
    await assertFails(getDocs(collection(member(), 'posts')))
  })

  it('el autor lee su propuesta pendiente; otro member no', async () => {
    await assertSucceeds(getDoc(doc(member(), 'posts/propuesta')))
    await assertFails(getDoc(doc(member(OTHER), 'posts/propuesta')))
  })

  it('el admin lo lee todo', async () => {
    await assertSucceeds(getDoc(doc(admin(), 'posts/borrador')))
    await assertSucceeds(getDoc(doc(admin(), 'posts/propuesta')))
    await assertSucceeds(getDocs(collection(admin(), 'posts')))
  })
})

describe('posts: escritura del admin', () => {
  it('crea un post válido', async () => {
    await assertSucceeds(setDoc(doc(admin(), 'posts/nuevo'), newPost('nuevo', ADMIN)))
  })

  it('crea un post publicado con portada', async () => {
    await assertSucceeds(
      setDoc(
        doc(admin(), 'posts/nuevo'),
        newPost('nuevo', ADMIN, {
          status: 'published',
          publishedAt: serverTimestamp(),
          coverUrl: 'https://example.com/a.png',
        }),
      ),
    )
  })

  it('actualiza y borra', async () => {
    await assertSucceeds(
      updateDoc(doc(admin(), 'posts/borrador'), { title: 'Otro', updatedAt: serverTimestamp() }),
    )
    await assertSucceeds(deleteDoc(doc(admin(), 'posts/borrador')))
  })

  it('aprueba una propuesta manteniendo el autor', async () => {
    await assertSucceeds(
      updateDoc(doc(admin(), 'posts/propuesta'), {
        status: 'published',
        publishedAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      }),
    )
  })

  it('no puede cambiar el autor ni la fecha de creación', async () => {
    await assertFails(
      updateDoc(doc(admin(), 'posts/propuesta'), {
        authorId: ADMIN,
        updatedAt: serverTimestamp(),
      }),
    )
    await assertFails(
      updateDoc(doc(admin(), 'posts/borrador'), {
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      }),
    )
  })

  it('no puede crear con autor ajeno', async () => {
    await assertFails(setDoc(doc(admin(), 'posts/nuevo'), newPost('nuevo', OTHER)))
  })

  describe('validación de campos', () => {
    const casos: [string, Record<string, unknown>][] = [
      ['slug distinto del id', { slug: 'otro' }],
      ['título vacío', { title: '' }],
      ['título demasiado largo', { title: 'x'.repeat(151) }],
      ['estado inventado', { status: 'secreto' }],
      ['categoría inexistente', { categoryId: 'no-existe' }],
      ['más de 10 tags', { tags: Array.from({ length: 11 }, (_, i) => `t${i}`) }],
      ['coverUrl no string', { coverUrl: 42 }],
      ['campo extra', { hackeado: true }],
      ['updatedAt falso', { updatedAt: EPOCH }],
    ]
    it.each(casos)('rechaza: %s', async (_nombre, override) => {
      await assertFails(setDoc(doc(admin(), 'posts/nuevo'), newPost('nuevo', ADMIN, override)))
    })

    it('rechaza si falta un campo', async () => {
      const sinExcerpt: Record<string, unknown> = newPost('nuevo', ADMIN)
      delete sinExcerpt.excerpt
      await assertFails(setDoc(doc(admin(), 'posts/nuevo'), sinExcerpt))
    })
  })
})

describe('posts: escritura de miembros', () => {
  it('con membersCanPost=false no pueden proponer', async () => {
    await assertFails(
      setDoc(doc(member(), 'posts/mio'), newPost('mio', MEMBER, { status: 'pending' })),
    )
  })

  it('sin documento settings/blog cuenta como false', async () => {
    await testEnv.clearFirestore()
    await seed(null)
    await assertFails(
      setDoc(doc(member(), 'posts/mio'), newPost('mio', MEMBER, { status: 'pending' })),
    )
  })

  describe('con membersCanPost=true', () => {
    beforeEach(async () => {
      await testEnv.clearFirestore()
      await seed(true)
    })

    it('pueden proponer un post pendiente', async () => {
      await assertSucceeds(
        setDoc(doc(member(), 'posts/mio'), newPost('mio', MEMBER, { status: 'pending' })),
      )
      await assertSucceeds(
        setDoc(doc(memberEsp(), 'posts/mio2'), newPost('mio2', 'esp', { status: 'pending' })),
      )
    })

    it('no pueden publicarlo ni dejarlo en borrador', async () => {
      await assertFails(
        setDoc(
          doc(member(), 'posts/mio'),
          newPost('mio', MEMBER, { status: 'published', publishedAt: serverTimestamp() }),
        ),
      )
      await assertFails(setDoc(doc(member(), 'posts/mio'), newPost('mio', MEMBER)))
    })

    it('no pueden pisar un post existente con el mismo slug', async () => {
      await assertFails(
        setDoc(
          doc(member(), 'posts/publicado'),
          newPost('publicado', MEMBER, { status: 'pending' }),
        ),
      )
      await assertFails(
        setDoc(doc(member(), 'posts/borrador'), newPost('borrador', MEMBER, { status: 'pending' })),
      )
    })

    it('no pueden proponer a nombre de otro', async () => {
      await assertFails(
        setDoc(doc(member(), 'posts/mio'), newPost('mio', OTHER, { status: 'pending' })),
      )
    })

    it('no pueden editar ni borrar (ni su propuesta)', async () => {
      await assertFails(
        updateDoc(doc(member(), 'posts/propuesta'), {
          title: 'Cambio',
          updatedAt: serverTimestamp(),
        }),
      )
      await assertFails(deleteDoc(doc(member(), 'posts/propuesta')))
    })

    it('sin sesión tampoco', async () => {
      await assertFails(
        setDoc(doc(anon(), 'posts/mio'), newPost('mio', MEMBER, { status: 'pending' })),
      )
    })
  })

  it('un member nunca edita ni borra posts publicados', async () => {
    await assertFails(
      updateDoc(doc(member(), 'posts/publicado'), { title: 'x', updatedAt: serverTimestamp() }),
    )
    await assertFails(deleteDoc(doc(member(), 'posts/publicado')))
  })
})

describe('comentarios', () => {
  const comments = (db: Db, post = 'publicado') => collection(db, 'posts', post, 'comments')

  it('un member lee los comentarios de un post publicado', async () => {
    await assertSucceeds(getDocs(comments(member())))
  })

  it('sin sesión no se leen', async () => {
    await assertFails(getDocs(comments(anon())))
  })

  it('en un borrador solo los lee el admin', async () => {
    await assertFails(getDocs(comments(member(), 'borrador')))
    await assertSucceeds(getDocs(comments(admin(), 'borrador')))
  })

  it('un member comenta en un post publicado', async () => {
    await assertSucceeds(setDoc(doc(comments(member())), comment(MEMBER)))
    await assertSucceeds(setDoc(doc(comments(memberEsp())), comment('esp')))
  })

  it('no se comenta en borradores, ni sin sesión, ni a nombre de otro', async () => {
    await assertFails(setDoc(doc(comments(member(), 'borrador')), comment(MEMBER)))
    await assertFails(setDoc(doc(comments(anon())), comment(MEMBER)))
    await assertFails(setDoc(doc(comments(member())), comment(OTHER)))
  })

  it('valida el contenido del comentario', async () => {
    await assertFails(setDoc(doc(comments(member())), comment(MEMBER, { content: '' })))
    await assertFails(
      setDoc(doc(comments(member())), comment(MEMBER, { content: 'x'.repeat(2001) })),
    )
    await assertFails(setDoc(doc(comments(member())), comment(MEMBER, { createdAt: EPOCH })))
    await assertFails(setDoc(doc(comments(member())), comment(MEMBER, { likes: 99 })))
  })

  it('nadie edita comentarios, ni el admin', async () => {
    await assertFails(
      updateDoc(doc(member(), 'posts/publicado/comments/c-member'), { content: 'editado' }),
    )
    await assertFails(
      updateDoc(doc(admin(), 'posts/publicado/comments/c-member'), { content: 'editado' }),
    )
  })

  it('un member borra el suyo pero no el de otro', async () => {
    await assertSucceeds(deleteDoc(doc(member(), 'posts/publicado/comments/c-member')))
    await assertFails(deleteDoc(doc(member(), 'posts/publicado/comments/c-otro')))
  })

  it('el admin borra cualquier comentario', async () => {
    await assertSucceeds(deleteDoc(doc(admin(), 'posts/publicado/comments/c-otro')))
  })
})

describe('categorías', () => {
  const cat = { name: 'Videojuegos', slug: 'videojuegos', suit: '♥', order: 2 }

  it('las leen los miembros, no los anónimos', async () => {
    await assertSucceeds(getDocs(collection(member(), 'categories')))
    await assertFails(getDocs(collection(anon(), 'categories')))
  })

  it('solo el admin las crea, edita y borra', async () => {
    await assertFails(setDoc(doc(member(), 'categories/videojuegos'), cat))
    await assertFails(setDoc(doc(memberEsp(), 'categories/videojuegos'), cat))
    await assertSucceeds(setDoc(doc(admin(), 'categories/videojuegos'), cat))
    await assertSucceeds(updateDoc(doc(admin(), 'categories/anime'), { order: 5 }))
    await assertSucceeds(deleteDoc(doc(admin(), 'categories/anime')))
  })

  it('valida palo, slug y orden', async () => {
    await assertFails(setDoc(doc(admin(), 'categories/videojuegos'), { ...cat, suit: '★' }))
    await assertFails(setDoc(doc(admin(), 'categories/videojuegos'), { ...cat, slug: 'otro' }))
    await assertFails(setDoc(doc(admin(), 'categories/videojuegos'), { ...cat, order: 'uno' }))
  })
})

describe('settings/blog', () => {
  it('lo leen los miembros, no los anónimos', async () => {
    await assertSucceeds(getDoc(doc(member(), 'settings/blog')))
    await assertFails(getDoc(doc(anon(), 'settings/blog')))
  })

  it('solo el admin cambia membersCanPost', async () => {
    await assertFails(setDoc(doc(member(), 'settings/blog'), { membersCanPost: true }))
    await assertSucceeds(setDoc(doc(admin(), 'settings/blog'), { membersCanPost: true }))
  })

  it('valida el tipo y los campos', async () => {
    await assertFails(setDoc(doc(admin(), 'settings/blog'), { membersCanPost: 'sí' }))
    await assertFails(setDoc(doc(admin(), 'settings/blog'), { membersCanPost: true, x: 1 }))
  })

  it('otros documentos de settings están cerrados', async () => {
    await assertFails(setDoc(doc(admin(), 'settings/otro'), { a: 1 }))
    await assertFails(getDoc(doc(member(), 'settings/otro')))
  })
})
