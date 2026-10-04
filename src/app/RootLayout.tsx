import { Outlet } from 'react-router'
import { SiteHeader } from '@/shared/components/SiteHeader'

export function RootLayout() {
  return (
    <>
      <a className="skip-link" href="#contenido">
        Saltar al contenido
      </a>
      <SiteHeader />
      <main id="contenido" tabIndex={-1}>
        <Outlet />
      </main>
    </>
  )
}
