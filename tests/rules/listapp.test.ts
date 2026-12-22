import {
  assertFails,
  assertSucceeds,
  type RulesTestEnvironment,
} from '@firebase/rules-unit-testing'
import { deleteDoc, doc, getDoc, setDoc, Timestamp } from 'firebase/firestore'
import { afterAll, beforeAll, beforeEach, describe, it } from 'vitest'
import { createTestEnv } from './helpers.ts'

let testEnv: RulesTestEnvironment

const ADMIN = 'mauro'
const EPOCH = Timestamp.fromMillis(0)

const anon = () => testEnv.unauthenticatedContext().firestore()
const user = (uid: string, claims?: Record<string, unknown>) =>
  testEnv.authenticatedContext(uid, claims).firestore()
const admin = () => user(ADMIN, { role: 'admin' })

function member(uid: string, status: string) {
  return {
    displayName: uid,
    email: `${uid}@ejemplo.com`,
    status,
    vip: false,
    createdAt: EPOCH,
    updatedAt: EPOCH,
    updatedBy: uid,
  }
}

function listAppDoc(uid: string, overrides: Record<string, unknown> = {}) {
  return {
    uid,
    payload: JSON.stringify({ format: 'listapp-backup', version: 7 }),
    updatedAt: 1700000000000,
    updatedBy: uid,
    ...overrides,
  }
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
    await setDoc(doc(db, 'members/activo'), member('activo', 'active'))
    await setDoc(doc(db, 'members/pendiente'), member('pendiente', 'pending'))
    await setDoc(doc(db, 'members/baneado'), member('baneado', 'banned'))
  })
})

describe('listapp: lectura y escritura por usuario', () => {
  it('un miembro activo crea y lee su propio documento', async () => {
    await assertSucceeds(setDoc(doc(user('activo'), 'listapp/activo'), listAppDoc('activo')))
    await assertSucceeds(getDoc(doc(user('activo'), 'listapp/activo')))
  })

  it('un miembro activo actualiza su documento', async () => {
    await testEnv.withSecurityRulesDisabled(async (context) => {
      await setDoc(doc(context.firestore(), 'listapp/activo'), listAppDoc('activo'))
    })
    await assertSucceeds(
      setDoc(doc(user('activo'), 'listapp/activo'), listAppDoc('activo', { payload: '{"x":1}' })),
    )
  })

  it('un miembro no puede leer ni escribir el documento de otro', async () => {
    await testEnv.withSecurityRulesDisabled(async (context) => {
      await setDoc(doc(context.firestore(), 'listapp/activo'), listAppDoc('activo'))
    })
    await assertFails(getDoc(doc(user('otro'), 'listapp/activo')))
    await assertFails(setDoc(doc(user('otro'), 'listapp/activo'), listAppDoc('otro')))
  })

  it('el uid del documento debe coincidir con el usuario autenticado', async () => {
    await assertFails(setDoc(doc(user('activo'), 'listapp/activo'), listAppDoc('otro')))
  })

  it('un miembro pendiente o baneado no puede leer ni escribir', async () => {
    await assertFails(setDoc(doc(user('pendiente'), 'listapp/pendiente'), listAppDoc('pendiente')))
    await assertFails(setDoc(doc(user('baneado'), 'listapp/baneado'), listAppDoc('baneado')))
  })

  it('un usuario anónimo no tiene acceso', async () => {
    await assertFails(getDoc(doc(anon(), 'listapp/activo')))
    await assertFails(setDoc(doc(anon(), 'listapp/activo'), listAppDoc('activo')))
  })

  it('el admin puede leer el documento de cualquier miembro', async () => {
    await testEnv.withSecurityRulesDisabled(async (context) => {
      await setDoc(doc(context.firestore(), 'listapp/activo'), listAppDoc('activo'))
    })
    await assertSucceeds(getDoc(doc(admin(), 'listapp/activo')))
  })

  it('el admin con rol admin puede escribir su propio documento aunque no tenga ficha', async () => {
    await assertSucceeds(setDoc(doc(admin(), 'listapp/mauro'), listAppDoc(ADMIN)))
  })

  it('acepta un payload cerca del límite de 1 MB', async () => {
    await assertSucceeds(
      setDoc(
        doc(user('activo'), 'listapp/activo'),
        listAppDoc('activo', { payload: 'x'.repeat(1_000_000) }),
      ),
    )
  })

  it('rechaza campos extra y payloads demasiado grandes', async () => {
    await assertFails(
      setDoc(doc(user('activo'), 'listapp/activo'), listAppDoc('activo', { extra: true })),
    )
    await assertFails(
      setDoc(
        doc(user('activo'), 'listapp/activo'),
        listAppDoc('activo', { payload: 'x'.repeat(1_000_001) }),
      ),
    )
    await assertFails(
      setDoc(doc(user('activo'), 'listapp/activo'), listAppDoc('activo', { updatedAt: 'ayer' })),
    )
  })

  it('el dueño puede borrar su documento', async () => {
    await testEnv.withSecurityRulesDisabled(async (context) => {
      await setDoc(doc(context.firestore(), 'listapp/activo'), listAppDoc('activo'))
    })
    await assertSucceeds(deleteDoc(doc(user('activo'), 'listapp/activo')))
  })
})
