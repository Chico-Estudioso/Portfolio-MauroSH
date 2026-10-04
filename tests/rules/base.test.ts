import { assertFails, type RulesTestEnvironment } from '@firebase/rules-unit-testing'
import { doc, getDoc, setDoc } from 'firebase/firestore'
import { afterAll, beforeAll, describe, it } from 'vitest'
import { createTestEnv } from './helpers.ts'

let testEnv: RulesTestEnvironment

beforeAll(async () => {
  testEnv = await createTestEnv()
})

afterAll(async () => {
  await testEnv.cleanup()
})

describe('reglas base', () => {
  it('deniega leer colecciones desconocidas', async () => {
    const db = testEnv.unauthenticatedContext().firestore()
    await assertFails(getDoc(doc(db, 'cualquier/cosa')))
  })

  it('deniega escribir colecciones desconocidas, incluso con sesión', async () => {
    const db = testEnv.authenticatedContext('alguien').firestore()
    await assertFails(setDoc(doc(db, 'cualquier/cosa'), { a: 1 }))
  })
})
