import { lazy, Suspense } from 'react'
import { Outlet, useLocation } from 'react-router'
import { useAuth } from '@/features/auth/useAuth'
import { useCtrlWatcher } from '@/features/minigame/useCtrlWatcher'
import { SiteHeader } from '@/shared/components/SiteHeader'

// Nombre neutro a propósito: es lo único que se ve del puzzle en el bundle principal
const Efectos = lazy(() => import('@/features/minigame/Efectos'))

export function RootLayout() {
  const { loading, user } = useAuth()
  const { pathname } = useLocation()
  const puzzle = useCtrlWatcher(!loading && !user && pathname === '/')

  return (
    <>
      <a className="skip-link" href="#contenido">
        Saltar al contenido
      </a>
      <SiteHeader />
      <main id="contenido" tabIndex={-1}>
        <Outlet />
      </main>
      {puzzle && (
        <Suspense fallback={null}>
          <Efectos />
        </Suspense>
      )}
    </>
  )
}
