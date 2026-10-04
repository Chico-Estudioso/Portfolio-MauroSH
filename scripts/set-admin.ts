/**
 * Asigna un rol (custom claim `role`) a un usuario. Por defecto, `admin`.
 * SOLO LOCAL: usa el Admin SDK con credenciales que nunca se suben al repo.
 *
 * Uso:
 *   npm run set-admin -- <email>                    # da admin en PRODUCCIÓN
 *   npm run set-admin -- <email> --role memberEsp   # cualquier rol: admin | memberEsp | member
 *   npm run set-admin -- <email> --revoke           # vuelve a member
 *   npm run set-admin -- <email> --emulator         # contra el Auth Emulator local
 *
 * Credenciales para producción (una de dos, ver docs/FIREBASE_SETUP.md):
 *   - GOOGLE_APPLICATION_CREDENTIALS=/ruta/FUERA/del/repo/clave.json
 *   - gcloud auth application-default login
 */
import { parseArgs } from 'node:util'
import { applicationDefault, initializeApp } from 'firebase-admin/app'
import { getAuth } from 'firebase-admin/auth'

const PROJECT_ID = 'portfolio-maurosh'
const EMULATOR_HOST = '127.0.0.1:9099'

// Mantener sincronizado con src/features/auth/roles.ts
const ROLES = ['admin', 'memberEsp', 'member'] as const
type Role = (typeof ROLES)[number]

function isRole(value: string): value is Role {
  return (ROLES as readonly string[]).includes(value)
}

function fail(message: string): never {
  console.error(`✖ ${message}`)
  process.exit(1)
}

if (process.env.CI) fail('Este script es solo para uso local; no se ejecuta en CI.')

const { values, positionals } = parseArgs({
  allowPositionals: true,
  options: {
    revoke: { type: 'boolean', default: false },
    role: { type: 'string', default: 'admin' },
    emulator: { type: 'boolean', default: false },
  },
})

const email = positionals[0]?.trim().toLowerCase()
if (!email?.includes('@')) {
  fail('Falta el email. Uso: npm run set-admin -- <email> [--role <rol>] [--revoke] [--emulator]')
}

if (values.revoke && values.role !== 'admin') fail('Usa --revoke o --role, no los dos.')
const requestedRole = values.revoke ? 'member' : values.role
if (!isRole(requestedRole))
  fail(`Rol desconocido "${requestedRole}". Válidos: ${ROLES.join(', ')}.`)
const role: Role = requestedRole

if (values.emulator) {
  process.env.FIREBASE_AUTH_EMULATOR_HOST = EMULATOR_HOST
} else if (process.env.FIREBASE_AUTH_EMULATOR_HOST) {
  fail('FIREBASE_AUTH_EMULATOR_HOST está definida. Usa --emulator o quítala para ir a producción.')
}

initializeApp({
  projectId: PROJECT_ID,
  ...(values.emulator ? {} : { credential: applicationDefault() }),
})

const target = values.emulator ? `emulador (${EMULATOR_HOST})` : `producción (${PROJECT_ID})`

try {
  const auth = getAuth()
  const user = await auth.getUserByEmail(email)
  // Conserva otros claims que pudiera tener y solo cambia `role`
  await auth.setCustomUserClaims(user.uid, { ...user.customClaims, role })
  console.log(`✔ ${email} ahora tiene rol "${role}" en ${target}.`)
  console.log(
    '  Cierra sesión y vuelve a entrar (o pulsa «Actualizar permisos» en /login) para que se aplique.',
  )
} catch (error) {
  const code =
    typeof error === 'object' && error !== null && 'code' in error ? String(error.code) : ''
  if (code === 'auth/user-not-found') {
    fail(
      `No existe ningún usuario con el email ${email} en ${target}. Regístrate primero en la web.`,
    )
  }
  fail(`No se pudo asignar el rol: ${error instanceof Error ? error.message : String(error)}`)
}
