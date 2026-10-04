import {
  assertFails,
  assertSucceeds,
  type RulesTestEnvironment,
} from '@firebase/rules-unit-testing'
import { deleteDoc, doc, getDoc, getDocs, collection, setDoc, updateDoc } from 'firebase/firestore'
import { afterAll, beforeAll, beforeEach, describe, it } from 'vitest'
import { createTestEnv } from './helpers.ts'

const PORTFOLIO_COLLECTIONS = [
  'profile',
  'education',
  'experience',
  'skills',
  'projects',
  'languages',
] as const

let testEnv: RulesTestEnvironment

beforeAll(async () => {
  testEnv = await createTestEnv()
})

afterAll(async () => {
  await testEnv.cleanup()
})

beforeEach(async () => {
  await testEnv.clearFirestore()
  // Datos de partida escritos saltándose las reglas
  await testEnv.withSecurityRulesDisabled(async (context) => {
    const db = context.firestore()
    for (const name of PORTFOLIO_COLLECTIONS) {
      await setDoc(doc(db, name, 'existente'), { titulo: 'semilla' })
    }
    await setDoc(doc(db, 'privado', 'doc'), { secreto: true })
  })
})

const anon = () => testEnv.unauthenticatedContext().firestore()
const memberSinClaim = () => testEnv.authenticatedContext('member-sin-claim').firestore()
const member = () => testEnv.authenticatedContext('member', { role: 'member' }).firestore()
const memberEsp = () => testEnv.authenticatedContext('esp', { role: 'memberEsp' }).firestore()
const admin = () => testEnv.authenticatedContext('mauro', { role: 'admin' }).firestore()

describe.each(PORTFOLIO_COLLECTIONS)('colección %s', (name) => {
  describe('lectura pública', () => {
    it('permite leer un documento sin sesión', async () => {
      await assertSucceeds(getDoc(doc(anon(), name, 'existente')))
    })

    it('permite listar la colección sin sesión', async () => {
      await assertSucceeds(getDocs(collection(anon(), name)))
    })

    it('permite leer a un member', async () => {
      await assertSucceeds(getDoc(doc(member(), name, 'existente')))
    })
  })

  describe('escritura denegada a no-admin', () => {
    it('deniega crear sin sesión', async () => {
      await assertFails(setDoc(doc(anon(), name, 'nuevo'), { titulo: 'x' }))
    })

    it('deniega crear a un usuario sin claim (member por defecto)', async () => {
      await assertFails(setDoc(doc(memberSinClaim(), name, 'nuevo'), { titulo: 'x' }))
    })

    it('deniega crear a un member', async () => {
      await assertFails(setDoc(doc(member(), name, 'nuevo'), { titulo: 'x' }))
    })

    it('deniega crear a un memberEsp', async () => {
      await assertFails(setDoc(doc(memberEsp(), name, 'nuevo'), { titulo: 'x' }))
    })

    it('deniega borrar a un memberEsp', async () => {
      await assertFails(deleteDoc(doc(memberEsp(), name, 'existente')))
    })

    it('deniega actualizar a un member', async () => {
      await assertFails(updateDoc(doc(member(), name, 'existente'), { titulo: 'x' }))
    })

    it('deniega borrar a un member', async () => {
      await assertFails(deleteDoc(doc(member(), name, 'existente')))
    })
  })

  describe('escritura del admin', () => {
    it('permite crear', async () => {
      await assertSucceeds(setDoc(doc(admin(), name, 'nuevo'), { titulo: 'x' }))
    })

    it('permite actualizar', async () => {
      await assertSucceeds(updateDoc(doc(admin(), name, 'existente'), { titulo: 'y' }))
    })

    it('permite borrar', async () => {
      await assertSucceeds(deleteDoc(doc(admin(), name, 'existente')))
    })
  })
})

describe('fuera del portfolio', () => {
  it('deniega leer colecciones desconocidas, incluso al admin', async () => {
    await assertFails(getDoc(doc(admin(), 'privado', 'doc')))
  })

  it('deniega escribir colecciones desconocidas, incluso al admin', async () => {
    await assertFails(setDoc(doc(admin(), 'privado', 'otro'), { a: 1 }))
  })

  it('deniega subcolecciones del portfolio, incluso al admin', async () => {
    await assertFails(setDoc(doc(admin(), 'projects', 'existente', 'extra', 'x'), { a: 1 }))
    await assertFails(getDoc(doc(anon(), 'projects', 'existente', 'extra', 'x')))
  })

  it('deniega escribir con un rol inventado', async () => {
    const db = testEnv.authenticatedContext('raro', { role: 'superadmin' }).firestore()
    await assertFails(setDoc(doc(db, 'projects', 'nuevo'), { titulo: 'x' }))
  })

  it('deniega escribir con el claim admin como booleano en vez de role', async () => {
    const db = testEnv.authenticatedContext('trampa', { admin: true }).firestore()
    await assertFails(setDoc(doc(db, 'projects', 'nuevo'), { titulo: 'x' }))
  })
})
