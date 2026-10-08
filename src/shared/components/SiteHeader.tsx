import { NavLink } from 'react-router'
import { useAuth, useHasRole } from '@/features/auth/useAuth'
import { ThemeToggle } from '@/shared/theme/ThemeToggle'

export function SiteHeader() {
  const { user } = useAuth()
  const isAdmin = useHasRole('admin')

  return (
    <header className="site-header">
      <NavLink to="/" className="site-header__brand">
        Mauro Serrano Hevia
      </NavLink>
      <nav aria-label="Principal">
        <ul className="site-header__nav">
          <li>
            <NavLink to="/" end>
              Inicio
            </NavLink>
          </li>
          {user && (
            <li>
              <NavLink to="/secreto">
                <span aria-hidden="true">🃏 </span>Secreto
              </NavLink>
            </li>
          )}
          {isAdmin && (
            <li>
              <NavLink to="/admin">Admin</NavLink>
            </li>
          )}
          {/* Sin sesión no hay ni rastro de cuentas: la web parece un portfolio normal.
              Solo se entra resolviendo el minijuego (/secreto/entrar). */}
          {user && (
            <li>
              <NavLink to="/login">Mi cuenta</NavLink>
            </li>
          )}
          <li>
            <ThemeToggle />
          </li>
        </ul>
      </nav>
    </header>
  )
}
