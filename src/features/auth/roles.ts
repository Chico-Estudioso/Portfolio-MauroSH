/**
 * Roles de mayor a menor. Cada rol incluye los permisos de los que tiene debajo:
 * admin ⊇ memberEsp ⊇ member.
 * `memberEsp` es un member especial (sus permisos extra están por definir).
 */
export const ROLES = ['admin', 'memberEsp', 'member'] as const
export type Role = (typeof ROLES)[number]

const RANK: Record<Role, number> = { member: 1, memberEsp: 2, admin: 3 }

export const ROLE_LABEL: Record<Role, string> = {
  admin: 'Administrador',
  memberEsp: 'Miembro especial',
  member: 'Miembro',
}

export function isRole(value: unknown): value is Role {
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

/** true si `role` tiene al menos los permisos de `required` */
export function hasRole(role: Role | null, required: Role): boolean {
  if (role === null) return false
  return RANK[role] >= RANK[required]
}
