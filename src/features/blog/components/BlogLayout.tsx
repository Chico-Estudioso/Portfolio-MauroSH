import { useEffect } from 'react'
import { NavLink, Outlet } from 'react-router'
import { useHasRole } from '@/features/auth/useAuth'
import { useTheme } from '@/shared/theme/ThemeContext'
import { JokerSmile } from './JokerSmile'
import '../blog.css'

/** Todo /secreto usa el tema oscuro "joker" */
export function BlogLayout() {
  const isAdmin = useHasRole('admin')
  const { reapply } = useTheme()

  useEffect(() => {
    const root = document.documentElement
    root.dataset.theme = 'joker'
    return () => {
      // Al salir del blog vuelve el tema elegido por el visitante (claro u oscuro)
      delete root.dataset.theme
      reapply()
    }
  }, [reapply])

  return (
    <div className="blog">
      <div className="blog__banner">
        <p className="blog__kicker">Acceso concedido</p>
        <p className="blog__brand">
          <span aria-hidden="true">🃏</span> El rincón secreto
        </p>
        <JokerSmile className="blog__smile" />
        <nav aria-label="Blog" className="blog__nav">
          <NavLink to="/secreto" end>
            Portada
          </NavLink>
          {isAdmin && <NavLink to="/secreto/editor">Nuevo post</NavLink>}
          {isAdmin && <NavLink to="/secreto/ajustes">Ajustes del blog</NavLink>}
        </nav>
      </div>
      <Outlet />
    </div>
  )
}
