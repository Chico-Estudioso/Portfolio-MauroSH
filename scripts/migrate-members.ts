/**
 * Crea members/{uid} como 'active' para las cuentas que ya existían antes de la aprobación,
 * para que nadie pierda el acceso al blog. Las cuentas con documento no se tocan.
 * SOLO LOCAL: Admin SDK con credenciales que nunca se suben al repo (ver set-admin.ts).
 *
 * Uso:
 *   npm run migrate:members -- --dry-run    # enseña qué haría, sin escribir
 *   npm run migrate:members                 # producción
 *   npm run migrate:members -- --emulator   # emuladores locales
 */
import { parseArgs } from 'node:util'
import { applicationDefault, initializeApp } from 'firebase-admin/app'
import { getAuth } from 'firebase-admin/auth'
import { FieldValue, getFirestore } from 'firebase-admin/firestore'

const PROJECT_ID = 'portfolio-maurosh'

if (process.env.CI) {
  console.error('✖ Este script es solo para uso local.')
  process.exit(1)
}

const { values } = parseArgs({
  options: {
    emulator: { type: 'boolean', default: false },
    'dry-run': { type: 'boolean', default: false },
  },
})

if (values.emulator) {
  process.env.FIREBASE_AUTH_EMULATOR_HOST ??= '127.0.0.1:9099'
  process.env.FIRESTORE_EMULATOR_HOST ??= '127.0.0.1:8080'
} else {
  delete process.env.FIREBASE_AUTH_EMULATOR_HOST
  delete process.env.FIRESTORE_EMULATOR_HOST
}

initializeApp({
  projectId: PROJECT_ID,
  ...(values.emulator ? {} : { credential: applicationDefault() }),
})
const auth = getAuth()
const db = getFirestore()

let created = 0
let skipped = 0
let pageToken: string | undefined
do {
  const page = await auth.listUsers(1000, pageToken)
  for (const user of page.users) {
    // El admin no necesita documento: las reglas le dejan pasar siempre
    if (user.customClaims?.role === 'admin') continue
    const ref = db.doc(`members/${user.uid}`)
    if ((await ref.get()).exists) {
      skipped++
      continue
    }
    console.log(`+ ${user.email ?? user.uid} → aprobado`)
    if (!values['dry-run']) {
      await ref.set({
        displayName: (user.displayName ?? '').slice(0, 100),
        email: (user.email ?? '').slice(0, 200),
        status: 'active',
        vip: user.customClaims?.role === 'memberEsp',
        createdAt: user.metadata.creationTime
          ? new Date(user.metadata.creationTime)
          : FieldValue.serverTimestamp(),
        updatedAt: FieldValue.serverTimestamp(),
        updatedBy: 'migracion',
      })
    }
    created++
  }
  pageToken = page.pageToken
} while (pageToken)

const target = values.emulator ? 'emulador' : `producción (${PROJECT_ID})`
console.log(
  `✔ ${target}: ${String(created)} ${values['dry-run'] ? 'se crearían' : 'creados'} como aprobados, ${String(skipped)} ya tenían documento.`,
)
