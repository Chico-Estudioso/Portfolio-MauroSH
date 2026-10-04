import { useContext } from 'react'
import { AuthContext, type AuthContextValue } from './AuthContext'
import { hasRole, type Role } from './roles'

export function useAuth(): AuthContextValue {
  const context = useContext(AuthContext)
  if (!context) throw new Error('useAuth() debe usarse dentro de <AuthProvider>')
  return context
}

/** true si hay sesión y el usuario tiene al menos ese rol (admin incluye member) */
export function useHasRole(required: Role): boolean {
  const { user, role } = useAuth()
  return user !== null && hasRole(role, required)
}
