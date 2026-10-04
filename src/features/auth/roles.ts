export const ROLES = ['admin', 'member'] as const
export type Role = (typeof ROLES)[number]

function isRole(value: unknown): value is Role {
  return typeof value === 'string' && (ROLES as readonly string[]).includes(value)
}

/**
 * Traduce los custom claims del token a un rol.
 * Igual que en firestore.rules: sin claim `role` = member; un valor desconocido no da permisos.
 */
export function roleFromClaims(claims: Record<string, unknown>): Role | null {
  const role = claims.role
  if (role === undefined) return 'member'
  return isRole(role) ? role : null
}

export function hasRole(role: Role | null, required: Role): boolean {
  if (role === null) return false
  if (required === 'member') return true
  return role === 'admin'
}
