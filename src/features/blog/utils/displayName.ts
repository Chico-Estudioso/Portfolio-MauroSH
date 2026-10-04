import type { User } from 'firebase/auth'

/** Nombre público: nunca el email, para no exponerlo a otros miembros */
export function displayName(user: Pick<User, 'displayName'>): string {
  const name = user.displayName?.trim()
  return name ? name.slice(0, 100) : 'Miembro anónimo'
}
