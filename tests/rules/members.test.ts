import {
  assertFails,
  assertSucceeds,
  type RulesTestEnvironment,
} from '@firebase/rules-unit-testing'
import {
  collection,
  doc,
  getDoc,
  getDocs,
  serverTimestamp,
  setDoc,
  Timestamp,
  updateDoc,
} from 'firebase/firestore'
import { afterAll, beforeAll, beforeEach, describe, it } from 'vitest'
import { createTestEnv } from './helpers.ts'

let testEnv: RulesTestEnvironment

const ADMIN = 'mauro'
const EPOCH = Timestamp.fromMillis(0)

const anon = () => testEnv.unauthenticatedContext().firestore()
const user = (uid: string) => testEnv.authenticatedContext(uid).firestore()
const admin = () => testEnv.authenticatedContext(ADMIN, { role: 'admin' }).firestore()
const esp = (uid: string) => testEnv.authenticatedContext(uid, { role: 'memberEsp' }).firestore()

/** Documento tal y como lo crea el cliente al registrarse */
function newMember(uid: string, overrides: Record<string, unknown> = {}) {
  return {
    displayName: 'Nuevo',
    email: `${uid}@ejemplo.com`,
    status: 'pending',
    vip: false,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
    updatedBy: uid,
    ...overrides,
  }
}

function stored(uid: string, status: string) {
  return { ...newMember(uid, { status }), createdAt: EPOCH, updatedAt: EPOCH }
}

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
    await setDoc(doc(db, 'members/activo'), stored('activo', 'active'))
    await setDoc(doc(db, 'members/pendiente'), stored('pendiente', 'pending'))
    await setDoc(doc(db, 'members/baneado'), stored('baneado', 'banned'))
    await setDoc(doc(db, 'members/espPendiente'), stored('espPendiente', 'pending'))
    await setDoc(doc(db, 'categories/anime'), { name: 'Anime', slug: 'anime', suit: '♠', order: 1 })
  })
})

describe('members: alta', () => {
  it('un usuario crea su propio documento, pendiente y sin VIP', async () => {
    await assertSucceeds(setDoc(doc(user('nuevo'), 'members/nuevo'), newMember('nuevo')))
  })

  it('nadie se da de alta ya aprobado, como VIP o con datos de más', async () => {
    const db = user('nuevo')
    await assertFails(setDoc(doc(db, 'members/nuevo'), newMember('nuevo', { status: 'active' })))
    await assertFails(setDoc(doc(db, 'members/nuevo'), newMember('nuevo', { vip: true })))
    await assertFails(setDoc(doc(db, 'members/nuevo'), newMember('nuevo', { rol: 'admin' })))
  })

  it('no se puede crear el documento de otro ni sin sesión', async () => {
    await assertFails(setDoc(doc(user('nuevo'), 'members/otro'), newMember('otro')))
    await assertFails(setDoc(doc(anon(), 'members/nuevo'), newMember('nuevo')))
  })

  it('un pendiente no puede aprobarse ni rehacer su documento', async () => {
    const db = user('pendiente')
    await assertFails(updateDoc(doc(db, 'members/pendiente'), { status: 'active' }))
    await assertFails(setDoc(doc(db, 'members/pendiente'), newMember('pendiente')))
  })
})

describe('members: lectura', () => {
  it('cada uno lee solo el suyo; listar es del admin', async () => {
    await assertSucceeds(getDoc(doc(user('pendiente'), 'members/pendiente')))
    await assertFails(getDoc(doc(user('pendiente'), 'members/activo')))
    await assertFails(getDocs(collection(user('activo'), 'members')))
    await assertSucceeds(getDocs(collection(admin(), 'members')))
  })
})

describe('members: gestión del admin', () => {
  it('el admin aprueba, banea y da VIP con historial', async () => {
    const ref = doc(admin(), 'members/pendiente')
    const meta = { updatedAt: serverTimestamp(), updatedBy: ADMIN }
    await assertSucceeds(updateDoc(ref, { status: 'active', ...meta }))
    await assertSucceeds(updateDoc(ref, { vip: true, ...meta }))
    await assertSucceeds(updateDoc(ref, { status: 'banned', ...meta }))
  })

  it('el admin no inventa estados ni toca el email o la fecha de alta', async () => {
    const ref = doc(admin(), 'members/pendiente')
    const meta = { updatedAt: serverTimestamp(), updatedBy: ADMIN }
    await assertFails(updateDoc(ref, { status: 'rey', ...meta }))
    await assertFails(updateDoc(ref, { email: 'x@y.z', ...meta }))
    await assertFails(updateDoc(ref, { status: 'active' }))
  })
})

describe('blog según el estado de la cuenta', () => {
  const read = (uid: string) => getDoc(doc(user(uid), 'categories/anime'))

  it('aprobado entra; pendiente, baneado y sin documento no', async () => {
    await assertSucceeds(read('activo'))
    await assertFails(read('pendiente'))
    await assertFails(read('baneado'))
    await assertFails(read('sinDocumento'))
  })

  it('el rol memberEsp tampoco entra si su cuenta está pendiente', async () => {
    await assertFails(getDoc(doc(esp('espPendiente'), 'categories/anime')))
  })

  it('el admin entra aunque no tenga documento', async () => {
    await assertSucceeds(getDoc(doc(admin(), 'categories/anime')))
  })
})
