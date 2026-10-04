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
const EPOCH = Timestamp.fromMillis(0)

const anon = () => testEnv.unauthenticatedContext().firestore()
const member = () => testEnv.authenticatedContext('member').firestore()
const memberEsp = () => testEnv.authenticatedContext('esp', { role: 'memberEsp' }).firestore()
const admin = () => testEnv.authenticatedContext(ADMIN, { role: 'admin' }).firestore()
const rolRaro = () => testEnv.authenticatedContext('raro', { role: 'superadmin' }).firestore()

type Db = ReturnType<typeof anon>

const meta = (uid = ADMIN) => ({ updatedAt: serverTimestamp(), updatedBy: uid })
const base = (order = 1, visible = true) => ({ order, visible })

/** Un elemento válido por colección (como lo escribe el cliente) */
const VALID: Record<string, Record<string, unknown>> = {
  experience: {
    role: 'Testing y programación',
    company: 'NTT DATA',
    location: 'España',
    start: '2024-10',
    end: '2025-01',
    kind: 'practicas',
    bullets: ['Scripts de testing automatizado'],
  },
  education: {
    title: 'DAW',
    center: 'IES Augustóbriga',
    location: 'Navalmoral de la Mata',
    start: '2022-09',
    end: null,
    thesis: 'Tienda online',
  },
  projects: {
    title: 'Lockapp',
    description: 'App social',
    stack: ['React'],
    url: '',
    repoUrl: '',
    imageUrl: '',
    featured: false,
  },
  skills: { name: 'Python', group: 'lenguajes', primary: true },
  languages: { name: 'Inglés', level: 'Avanzado' },
  socials: { label: 'Instagram', url: 'https://instagram.com/x', icon: 'instagram' },
  customSections: { title: 'Certificaciones', body: '- AWS Cloud Practitioner' },
}
const LIST_COLLECTIONS = Object.keys(VALID)

const profile = {
  name: 'Mauro Serrano Hevia',
  headline: 'Programador IA, web y multiplataforma',
  about: 'Hola',
  email: 'a@b.com',
  github: 'https://github.com/x',
  linkedin: '',
  location: '',
  photoUrl: '',
}

const stored = (data: Record<string, unknown>, visible: boolean) => ({
  ...data,
  ...base(1, visible),
  updatedAt: EPOCH,
  updatedBy: 'seed',
})

beforeAll(async () => {
  testEnv = await createTestEnv()
})

afterAll(async () => {
  await testEnv.cleanup()
})

beforeEach(async () => {
  await testEnv.clearFirestore()
  await testEnv.withSecurityRulesDisabled(async (context) => {
    const db = context.firestore()
    for (const name of LIST_COLLECTIONS) {
      const data = VALID[name] ?? {}
      await setDoc(doc(db, name, 'visible'), stored(data, true))
      await setDoc(doc(db, name, 'oculto'), stored(data, false))
    }
    await setDoc(doc(db, 'profile/main'), { ...profile, updatedAt: EPOCH, updatedBy: 'seed' })
    await setDoc(doc(db, 'private/profile'), {
      phone: '600000000',
      address: 'Calle Falsa 123',
      birthDate: '2000-01-01',
      updatedAt: EPOCH,
      updatedBy: 'seed',
    })
    await setDoc(doc(db, 'settings/site'), {
      hiddenSections: [],
      updatedAt: EPOCH,
      updatedBy: 'seed',
    })
    await setDoc(doc(db, 'posts/p/comments/c1'), { authorId: 'member', content: 'hola' })
  })
})

const visibleQuery = (db: Db, name: string) =>
  query(collection(db, name), where('visible', '==', true))

describe.each(LIST_COLLECTIONS)('lista %s', (name) => {
  const valid = VALID[name] ?? {}

  describe('lectura', () => {
    it('cualquiera lee lo visible (doc y consulta filtrada)', async () => {
      await assertSucceeds(getDoc(doc(anon(), name, 'visible')))
      await assertSucceeds(getDocs(visibleQuery(anon(), name)))
      await assertSucceeds(getDocs(visibleQuery(member(), name)))
    })

    it('nadie salvo el admin lee lo oculto', async () => {
      await assertFails(getDoc(doc(anon(), name, 'oculto')))
      await assertFails(getDoc(doc(member(), name, 'oculto')))
      await assertFails(getDoc(doc(memberEsp(), name, 'oculto')))
      await assertFails(getDocs(collection(anon(), name)))
      await assertSucceeds(getDoc(doc(admin(), name, 'oculto')))
      await assertSucceeds(getDocs(collection(admin(), name)))
    })
  })

  describe('escritura', () => {
    it('el admin crea, edita, oculta, reordena y borra', async () => {
      await assertSucceeds(setDoc(doc(admin(), name, 'nuevo'), { ...valid, ...base(), ...meta() }))
      await assertSucceeds(
        updateDoc(doc(admin(), name, 'visible'), { visible: false, order: 7, ...meta() }),
      )
      await assertSucceeds(deleteDoc(doc(admin(), name, 'visible')))
    })

    it('nadie más escribe', async () => {
      const data = { ...valid, ...base(), ...meta('member') }
      await assertFails(setDoc(doc(anon(), name, 'nuevo'), data))
      await assertFails(setDoc(doc(member(), name, 'nuevo'), data))
      await assertFails(setDoc(doc(memberEsp(), name, 'nuevo'), { ...data, ...meta('esp') }))
      await assertFails(setDoc(doc(rolRaro(), name, 'nuevo'), { ...data, ...meta('raro') }))
      await assertFails(deleteDoc(doc(member(), name, 'visible')))
    })

    it('exige el historial (updatedBy = admin, updatedAt = servidor)', async () => {
      await assertFails(
        setDoc(doc(admin(), name, 'nuevo'), { ...valid, ...base(), ...meta('otro') }),
      )
      await assertFails(
        setDoc(doc(admin(), name, 'nuevo'), {
          ...valid,
          ...base(),
          updatedAt: EPOCH,
          updatedBy: ADMIN,
        }),
      )
      await assertFails(updateDoc(doc(admin(), name, 'visible'), { visible: false }))
    })

    it('rechaza campos extra, faltantes o con tipos erróneos', async () => {
      await assertFails(
        setDoc(doc(admin(), name, 'nuevo'), { ...valid, ...base(), ...meta(), extra: 1 }),
      )
      await assertFails(setDoc(doc(admin(), name, 'nuevo'), { ...valid, ...meta(), order: 1 }))
      await assertFails(
        setDoc(doc(admin(), name, 'nuevo'), { ...valid, ...meta(), order: '1', visible: true }),
      )
    })
  })
})

describe('validaciones específicas', () => {
  const write = (name: string, data: Record<string, unknown>) =>
    setDoc(doc(admin(), name, 'nuevo'), { ...VALID[name], ...data, ...base(), ...meta() })

  it.each([
    ['experience', { role: '' }],
    ['experience', { kind: 'becario' }],
    ['experience', { start: '2024/10' }],
    ['experience', { end: '2024-13' }],
    ['experience', { bullets: 'no es lista' }],
    ['education', { title: '' }],
    ['projects', { title: 'x'.repeat(121) }],
    ['projects', { featured: 'sí' }],
    ['skills', { group: 'magia' }],
    ['skills', { name: '' }],
    ['languages', { name: '' }],
    ['socials', { icon: 'myspace' }],
    ['socials', { url: '' }],
    ['customSections', { title: '' }],
    ['customSections', { body: 'x'.repeat(10001) }],
  ])('rechaza %s con %o', async (name, data) => {
    await assertFails(write(name, data))
  })

  it('acepta end = null (actualidad), fechas vacías y solo año', async () => {
    await assertSucceeds(write('experience', { end: null, start: '' }))
    await assertSucceeds(write('education', { start: '2025', end: '2026' }))
  })

  it('no se pueden escribir elementos de lista en colecciones desconocidas', async () => {
    await assertFails(setDoc(doc(admin(), 'cosas', 'x'), { ...VALID.skills, ...base(), ...meta() }))
  })
})

describe('profile/main', () => {
  it('lo lee cualquiera', async () => {
    await assertSucceeds(getDoc(doc(anon(), 'profile/main')))
  })

  it('solo el admin lo edita, con historial', async () => {
    await assertSucceeds(setDoc(doc(admin(), 'profile/main'), { ...profile, ...meta() }))
    await assertFails(setDoc(doc(member(), 'profile/main'), { ...profile, ...meta('member') }))
    await assertFails(setDoc(doc(admin(), 'profile/main'), { ...profile, updatedBy: ADMIN }))
  })

  it('acepta cvFile (referencia a media) y lo limita', async () => {
    await assertSucceeds(
      setDoc(doc(admin(), 'profile/main'), { ...profile, cvFile: 'media:abc', ...meta() }),
    )
    await assertFails(
      setDoc(doc(admin(), 'profile/main'), { ...profile, cvFile: 'x'.repeat(2001), ...meta() }),
    )
  })

  it('valida campos', async () => {
    await assertFails(setDoc(doc(admin(), 'profile/main'), { ...profile, name: '', ...meta() }))
    await assertFails(setDoc(doc(admin(), 'profile/main'), { ...profile, phone: '600', ...meta() }))
  })

  it('otros documentos de profile están cerrados', async () => {
    await assertFails(setDoc(doc(admin(), 'profile/otro'), { ...profile, ...meta() }))
    await assertFails(getDoc(doc(anon(), 'profile/otro')))
  })
})

describe('private/profile (datos privados)', () => {
  it('no lo lee nadie salvo el admin', async () => {
    await assertFails(getDoc(doc(anon(), 'private/profile')))
    await assertFails(getDoc(doc(member(), 'private/profile')))
    await assertFails(getDoc(doc(memberEsp(), 'private/profile')))
    await assertFails(getDoc(doc(rolRaro(), 'private/profile')))
    await assertSucceeds(getDoc(doc(admin(), 'private/profile')))
  })

  it('solo el admin lo escribe, con campos válidos', async () => {
    const data = { phone: '611', address: 'x', birthDate: '2000-01-01' }
    await assertSucceeds(setDoc(doc(admin(), 'private/profile'), { ...data, ...meta() }))
    await assertFails(setDoc(doc(member(), 'private/profile'), { ...data, ...meta('member') }))
    await assertFails(setDoc(doc(admin(), 'private/profile'), { ...data, dni: '1', ...meta() }))
  })

  it('otros documentos de private están cerrados', async () => {
    await assertFails(getDoc(doc(admin(), 'private/otro')))
  })
})

describe('settings/site', () => {
  it('lo lee cualquiera y solo lo escribe el admin', async () => {
    await assertSucceeds(getDoc(doc(anon(), 'settings/site')))
    await assertSucceeds(
      setDoc(doc(admin(), 'settings/site'), { hiddenSections: ['idiomas'], ...meta() }),
    )
    await assertFails(
      setDoc(doc(member(), 'settings/site'), { hiddenSections: [], ...meta('member') }),
    )
  })
})

describe('settings/site ampliado', () => {
  const site = { hiddenSections: [], sectionOrder: ['proyectos', 'custom:abc'] }

  it('acepta orden de secciones y tema por defecto', async () => {
    await assertSucceeds(
      setDoc(doc(admin(), 'settings/site'), { ...site, defaultTheme: 'dark', ...meta() }),
    )
  })

  it('rechaza un tema desconocido o campos extra', async () => {
    await assertFails(
      setDoc(doc(admin(), 'settings/site'), { ...site, defaultTheme: 'neon', ...meta() }),
    )
    await assertFails(setDoc(doc(admin(), 'settings/site'), { ...site, color: 'x', ...meta() }))
  })
})

describe('settings/texts', () => {
  it('lo lee cualquiera; solo el admin escribe un mapa de textos', async () => {
    await assertSucceeds(getDoc(doc(anon(), 'settings/texts')))
    await assertSucceeds(
      setDoc(doc(admin(), 'settings/texts'), { values: { heroKicker: 'Hola' }, ...meta() }),
    )
    await assertFails(setDoc(doc(member(), 'settings/texts'), { values: {}, ...meta('member') }))
    await assertFails(setDoc(doc(admin(), 'settings/texts'), { values: 'no', ...meta() }))
  })
})

describe('settings/seo', () => {
  const seo = { title: 'Mauro', description: 'Portfolio', image: '' }

  it('lo lee cualquiera; solo el admin escribe, con límites', async () => {
    await assertSucceeds(getDoc(doc(anon(), 'settings/seo')))
    await assertSucceeds(setDoc(doc(admin(), 'settings/seo'), { ...seo, ...meta() }))
    await assertFails(setDoc(doc(member(), 'settings/seo'), { ...seo, ...meta('member') }))
    await assertFails(
      setDoc(doc(admin(), 'settings/seo'), { ...seo, title: 'x'.repeat(71), ...meta() }),
    )
  })
})

describe('media (archivos en Firestore)', () => {
  const file = { name: 'foto.webp', mime: 'image/webp', size: 120000, chunks: 1 }

  it('cualquiera lee archivos y trozos', async () => {
    await testEnv.withSecurityRulesDisabled(async (context) => {
      await setDoc(doc(context.firestore(), 'media/m1'), {
        ...file,
        updatedAt: EPOCH,
        updatedBy: 'seed',
      })
      await setDoc(doc(context.firestore(), 'media/m1/chunks/0'), { data: 'AAAA' })
    })
    await assertSucceeds(getDoc(doc(anon(), 'media/m1')))
    await assertSucceeds(getDoc(doc(anon(), 'media/m1/chunks/0')))
  })

  it('solo el admin sube y borra', async () => {
    await assertSucceeds(setDoc(doc(admin(), 'media/m2'), { ...file, ...meta() }))
    await assertSucceeds(setDoc(doc(admin(), 'media/m2/chunks/0'), { data: 'AAAA' }))
    await assertFails(setDoc(doc(member(), 'media/m3'), { ...file, ...meta('member') }))
    await assertFails(setDoc(doc(member(), 'media/m2/chunks/1'), { data: 'AAAA' }))
    await assertFails(deleteDoc(doc(member(), 'media/m2')))
    await assertSucceeds(deleteDoc(doc(admin(), 'media/m2/chunks/0')))
    await assertSucceeds(deleteDoc(doc(admin(), 'media/m2')))
  })

  it('valida tipo, tamaño y trozos', async () => {
    const bad = (data: Record<string, unknown>) =>
      setDoc(doc(admin(), 'media/m4'), { ...file, ...data, ...meta() })
    await assertFails(bad({ mime: 'image/svg+xml' }))
    await assertFails(bad({ mime: 'text/html' }))
    await assertFails(bad({ size: 5_000_000 }))
    await assertFails(bad({ chunks: 9 }))
    await assertFails(bad({ chunks: 0 }))
    await assertFails(setDoc(doc(admin(), 'media/m4/chunks/8'), { data: 'AAAA' }))
    await assertFails(setDoc(doc(admin(), 'media/m4/chunks/0'), { data: 'x'.repeat(800001) }))
    await assertFails(setDoc(doc(admin(), 'media/m4/chunks/0'), { data: 'AAAA', extra: 1 }))
  })
})

describe('moderación de comentarios (collectionGroup)', () => {
  it('el admin lista todos los comentarios', async () => {
    await assertSucceeds(getDocs(collectionGroup(admin(), 'comments')))
  })

  it('nadie más puede listarlos todos', async () => {
    await assertFails(getDocs(collectionGroup(member(), 'comments')))
    await assertFails(getDocs(collectionGroup(anon(), 'comments')))
  })
})
