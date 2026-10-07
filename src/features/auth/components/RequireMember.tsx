import type { ReactNode } from 'react'
import { Navigate } from 'react-router'
import { useAuth } from '../useAuth'
import { useMembership } from '../useMembership'

/**
 * Guarda del blog secreto. Es solo UX: aunque alguien la salte, las reglas de Firestore
 * no le dejan leer nada si su cuenta no está aprobada.
 */
export function RequireMember({ children }: { children: ReactNode }) {
  const { signOut } = useAuth()
  const membership = useMembership()

  switch (membership.status) {
    case 'loading':
      return (
        <p role="status" className="page">
          Comprobando acceso…
        </p>
      )
    case 'none':
      // Sin sesión: de vuelta a la home, sin pistas
      return <Navigate to="/" replace />
    case 'admin':
    case 'active':
      return children
    case 'pending':
      return (
        <section className="page">
          <h1>Acceso pendiente</h1>
          <p>
            Tu cuenta se ha creado, pero aún tiene que aprobarla el administrador. Vuelve a entrar
            más tarde.
          </p>
        </section>
      )
    case 'banned':
      return (
        <section className="page">
          <h1>Acceso denegado</h1>
          <p>Esta cuenta no tiene acceso a esta sección.</p>
          <button type="button" className="button" onClick={() => void signOut()}>
            Cerrar sesión
          </button>
        </section>
      )
    case 'error':
      return (
        <p role="alert" className="page">
          No se ha podido comprobar el acceso. Recarga la página.
        </p>
      )
  }
}
