import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { createMemoryRouter, RouterProvider } from 'react-router'
import { describe, expect, it } from 'vitest'
import type { AuthContextValue } from '@/features/auth/AuthContext'
import { AuthTestProvider, fakeAuth, fakeUser } from '@/test/authContext'
import { routes } from './router'

function renderAt(path: string, auth: AuthContextValue = fakeAuth()) {
  const router = createMemoryRouter(routes, { initialEntries: [path] })
  return render(
    <AuthTestProvider value={auth}>
      <RouterProvider router={router} />
    </AuthTestProvider>,
  )
}

describe('App', () => {
  it('renderiza la home', async () => {
    renderAt('/')
    expect(await screen.findByRole('heading', { level: 1, name: 'Portfolio' })).toBeInTheDocument()
  })

  it('el primer Tab enfoca "Saltar al contenido"', async () => {
    renderAt('/')
    await screen.findByRole('heading', { level: 1 })
    await userEvent.tab()
    expect(screen.getByRole('link', { name: 'Saltar al contenido' })).toHaveFocus()
  })

  it('muestra la 404 en rutas desconocidas', async () => {
    renderAt('/no-existe')
    expect(await screen.findByRole('heading', { name: 'Página no encontrada' })).toBeInTheDocument()
  })
})

describe('ruta /admin', () => {
  it('sin sesión redirige a /login', async () => {
    renderAt('/admin')
    expect(await screen.findByRole('heading', { level: 1, name: 'Acceder' })).toBeInTheDocument()
  })

  it('un member ve "Sin acceso"', async () => {
    renderAt('/admin', fakeAuth({ user: fakeUser(), role: 'member' }))
    expect(await screen.findByRole('heading', { name: 'Sin acceso' })).toBeInTheDocument()
  })

  it('el admin entra y ve el enlace Admin en la cabecera', async () => {
    renderAt('/admin', fakeAuth({ user: fakeUser(), role: 'admin' }))
    expect(await screen.findByRole('heading', { name: 'Administración' })).toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'Admin' })).toBeInTheDocument()
  })
})
