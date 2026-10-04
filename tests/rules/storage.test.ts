import {
  assertFails,
  assertSucceeds,
  type RulesTestEnvironment,
} from '@firebase/rules-unit-testing'
import { afterAll, beforeAll, beforeEach, describe, it } from 'vitest'
import { createTestEnv } from './helpers.ts'

let testEnv: RulesTestEnvironment

const PNG = new Uint8Array([0x89, 0x50, 0x4e, 0x47])

type Storage = ReturnType<ReturnType<RulesTestEnvironment['unauthenticatedContext']>['storage']>

/** UploadTask no es una Promise real; la convertimos para assertSucceeds/assertFails */
function put(storage: Storage, path: string, data: Uint8Array, contentType = 'image/png') {
  return storage
    .ref(path)
    .put(data, { contentType })
    .then(() => undefined)
}

const anon = () => testEnv.unauthenticatedContext().storage()
const member = () => testEnv.authenticatedContext('member').storage()
const admin = () => testEnv.authenticatedContext('mauro', { role: 'admin' }).storage()

beforeAll(async () => {
  testEnv = await createTestEnv()
})

afterAll(async () => {
  await testEnv.cleanup()
})

beforeEach(async () => {
  await testEnv.clearStorage()
  await testEnv.withSecurityRulesDisabled(async (context) => {
    await put(context.storage(), 'blog/covers/existente.png', PNG)
  })
})

describe('Storage: portadas del blog', () => {
  it('el admin sube una imagen', async () => {
    await assertSucceeds(put(admin(), 'blog/covers/nueva.png', PNG))
  })

  it('un member no puede subir', async () => {
    await assertFails(put(member(), 'blog/covers/nueva.png', PNG))
  })

  it('sin sesión no se sube ni se lee', async () => {
    await assertFails(put(anon(), 'blog/covers/nueva.png', PNG))
    await assertFails(anon().ref('blog/covers/existente.png').getDownloadURL())
  })

  it('un member lee las portadas', async () => {
    await assertSucceeds(member().ref('blog/covers/existente.png').getDownloadURL())
  })

  it('rechaza archivos que no son imagen', async () => {
    await assertFails(put(admin(), 'blog/covers/script.js', PNG, 'text/javascript'))
    await assertFails(put(admin(), 'blog/covers/svg.svg', PNG, 'image/svg+xml'))
  })

  it('rechaza imágenes de 5 MB o más', async () => {
    const grande = new Uint8Array(5 * 1024 * 1024)
    await assertFails(put(admin(), 'blog/covers/grande.png', grande))
  })

  it('solo el admin borra', async () => {
    await assertFails(member().ref('blog/covers/existente.png').delete())
    await assertSucceeds(admin().ref('blog/covers/existente.png').delete())
  })

  it('portfolio/: lectura pública, escritura solo admin', async () => {
    await assertSucceeds(put(admin(), 'portfolio/foto.png', PNG))
    await assertFails(put(member(), 'portfolio/foto.png', PNG))
    await assertSucceeds(anon().ref('portfolio/foto.png').getDownloadURL())
    await assertFails(put(admin(), 'portfolio/x.svg', PNG, 'image/svg+xml'))
  })

  it('fuera de blog/covers todo está cerrado', async () => {
    await assertFails(put(admin(), 'otra/cosa.png', PNG))
  })
})
