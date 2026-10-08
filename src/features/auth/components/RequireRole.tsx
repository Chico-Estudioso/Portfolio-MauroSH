import type { ReactNode } from 'react'
import { Navigate } from 'react-router'
import { useAuth } from '../useAuth'
import { hasRole, type Role } from '../roles'

interface RequireRoleProps {
  requires: Role
  children: ReactNode
}

/**
 * Guarda de ruta. Es solo UX: la protección real de los datos está en firestore.rules.
 */
export function RequireRole({ requires, children }: RequireRoleProps) {
  const { loading, user, role } = useAuth()

  if (loading) {
    return (
      <p role="status" className="page">
        Comprobando sesión…
      </p>
    )
  }

  // Sin sesión, a la portada y sin pistas: no hay pantalla de login a la vista
  if (!user) return <Navigate to="/" replace />

  if (!hasRole(role, requires)) {
    return (
      <section className="page">
        <h1>Sin acceso</h1>
        <p>Tu cuenta no tiene permisos para ver esta sección.</p>
      </section>
    )
  }

  return children
}
