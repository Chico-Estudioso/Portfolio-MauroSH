import { useEffect, useState } from 'react'
import { NavLink, Outlet } from 'react-router'
import { useAuth, useHasRole } from '@/features/auth/useAuth'
import { useTheme } from '@/shared/theme/ThemeContext'
import { JokerCard } from './JokerCard'
import { JokerSmile } from './JokerSmile'
import { Logros } from './Logros'
import { PixelArt } from './PixelArt'
import { BOLT, PICKAXE, STRAW_HAT } from './pixelMaps'
import '../blog.css'

const UNLOCK_KEY = 'secreto-desbloqueado'

/** La animación de «desbloqueado» solo sale la primera vez de cada sesión */
function firstVisitThisSession(): boolean {
  try {
    return sessionStorage.getItem(UNLOCK_KEY) === null
  } catch {
    return false
  }
}

/** Todo /secreto usa el tema "joker": morado chillón y verde, con fondo vivo */
export function BlogLayout() {
  const isAdmin = useHasRole('admin')
  const { user } = useAuth()
  const { reapply } = useTheme()
  const [unlocking] = useState(firstVisitThisSession)

  useEffect(() => {
    const root = document.documentElement
    root.dataset.theme = 'joker'
    return () => {
      // Al salir del blog vuelve el tema elegido por el visitante (claro u oscuro)
      delete root.dataset.theme
      reapply()
    }
  }, [reapply])

  useEffect(() => {
    try {
      sessionStorage.setItem(UNLOCK_KEY, '1')
    } catch {
      // Sin almacenamiento: la animación saldrá en cada visita, sin más
    }
  }, [])

  return (
    <div className="blog">
      <div className="blog-backdrop" aria-hidden="true">
        <span className="blog-backdrop__swirl" />
        <span className="blog-backdrop__scanlines" />
      </div>

      <div className={unlocking ? 'blog__banner blog__banner--unlock' : 'blog__banner'}>
        <PixelArt map={PICKAXE} className="blog__sticker blog__sticker--pickaxe" />
        <PixelArt map={STRAW_HAT} className="blog__sticker blog__sticker--hat" />
        <PixelArt map={BOLT} className="blog__sticker blog__sticker--bolt" />
        <JokerCard className="blog__joker" />
        <div className="blog__banner-text">
          <p className="blog__kicker">Acceso concedido</p>
          <p className="blog__brand">El rincón secreto</p>
          <JokerSmile className="blog__smile" />
          <nav aria-label="Blog" className="blog__nav">
            <NavLink to="/secreto" end>
              Portada
            </NavLink>
            {user && <NavLink to={`/secreto/miembro/${user.uid}`}>Mi perfil</NavLink>}
            {isAdmin && <NavLink to="/secreto/editor">Nuevo post</NavLink>}
            {isAdmin && <NavLink to="/secreto/ajustes">Ajustes del blog</NavLink>}
          </nav>
        </div>
      </div>
      <Outlet />
      <Logros />
    </div>
  )
}
