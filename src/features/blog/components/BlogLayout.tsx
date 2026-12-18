import { useEffect, useState } from 'react'
import { NavLink, Outlet } from 'react-router'
import { useAuth, useHasRole } from '@/features/auth/useAuth'
import { useTheme } from '@/shared/theme/ThemeContext'
import { ArteProvider } from '../arte/ArteProvider'
import { ArtSlot } from '../arte/ArtSlot'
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
    <ArteProvider>
      <div className="blog">
        <div className="blog-backdrop" aria-hidden="true">
          <span className="blog-backdrop__swirl" />
          <span className="blog-backdrop__scanlines" />
        </div>

        <div className={unlocking ? 'blog__banner blog__banner--unlock' : 'blog__banner'}>
          <ArtSlot
            slot="pegatina-pico"
            className="blog__sticker blog__sticker--pickaxe"
            fallback={<PixelArt map={PICKAXE} className="blog__sticker blog__sticker--pickaxe" />}
          />
          <ArtSlot
            slot="pegatina-sombrero"
            className="blog__sticker blog__sticker--hat"
            fallback={<PixelArt map={STRAW_HAT} className="blog__sticker blog__sticker--hat" />}
          />
          <ArtSlot
            slot="pegatina-rayo"
            className="blog__sticker blog__sticker--bolt"
            fallback={<PixelArt map={BOLT} className="blog__sticker blog__sticker--bolt" />}
          />
          <JokerCard className="blog__joker" />
          <div className="blog__banner-text">
            <p className="blog__kicker">Acceso concedido</p>
            <p className="blog__brand">El rincón secreto</p>
            <ArtSlot
              slot="sonrisa"
              className="blog__smile"
              fallback={<JokerSmile className="blog__smile" />}
            />
            <nav aria-label="Blog" className="blog__nav">
              <NavLink to="/secreto" end>
                Portada
              </NavLink>
              <NavLink to="/secreto/listapp">ListApp</NavLink>
              {user && <NavLink to={`/secreto/miembro/${user.uid}`}>Mi perfil</NavLink>}
              {isAdmin && <NavLink to="/secreto/editor">Nuevo post</NavLink>}
              {isAdmin && <NavLink to="/secreto/ajustes">Panel del blog</NavLink>}
            </nav>
          </div>
        </div>
        <Outlet />
        <Logros />
      </div>
    </ArteProvider>
  )
}
