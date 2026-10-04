import { NavLink } from 'react-router'

export function SiteHeader() {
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
          <li>
            <NavLink to="/login">Acceder</NavLink>
          </li>
        </ul>
      </nav>
    </header>
  )
}
