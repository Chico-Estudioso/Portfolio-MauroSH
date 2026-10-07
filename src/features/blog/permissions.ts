import type { Category, PostStatus } from './types'

/**
 * Permisos del blog en la interfaz. Son un espejo de firestore.rules (que es la seguridad
 * real): aquí solo deciden qué botones y formularios se enseñan.
 */
export interface BlogAccess {
  isAdmin: boolean
  /** Rol memberEsp o marcado como VIP por el admin */
  isVip: boolean
}

export function canSee(category: Category, access: BlogAccess): boolean {
  return access.isAdmin || category.audience !== 'vip' || access.isVip
}

function meets(level: 'admin' | 'vip' | 'members' | 'nobody', access: BlogAccess): boolean {
  if (access.isAdmin) return true
  if (level === 'members') return true
  if (level === 'vip') return access.isVip
  return false
}

export function canPostIn(category: Category, access: BlogAccess): boolean {
  return canSee(category, access) && meets(category.whoPosts, access)
}

export function canCommentIn(category: Category | undefined, access: BlogAccess): boolean {
  // Sin categoría (borrada): como antes, comentan los miembros
  if (!category) return true
  return canSee(category, access) && meets(category.whoComments, access)
}

/** Estado con el que se guarda lo que publica un miembro (el admin elige) */
export function memberStatusFor(category: Category): PostStatus {
  return category.review ? 'pending' : 'published'
}
