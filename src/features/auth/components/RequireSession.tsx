import type { ReactNode } from 'react'
import { Navigate } from 'react-router'
import { useAuth } from '../useAuth'

/** Solo con sesión iniciada; si no, a la portada sin pistas (es solo UX, no seguridad) */
export function RequireSession({ children }: { children: ReactNode }) {
  const { loading, user } = useAuth()
  if (loading) {
    return (
      <p role="status" className="page">
        Cargando…
      </p>
    )
  }
  if (!user) return <Navigate to="/" replace />
  return children
}
