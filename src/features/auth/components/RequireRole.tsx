import type { ReactNode } from 'react'
import { Navigate, useLocation } from 'react-router'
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
  const location = useLocation()

  if (loading) {
    return (
      <p role="status" className="page">
        Comprobando sesión…
      </p>
    )
  }

  if (!user) {
    return <Navigate to="/login" replace state={{ from: location.pathname }} />
  }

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
