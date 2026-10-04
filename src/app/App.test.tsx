import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { createMemoryRouter, RouterProvider } from 'react-router'
import { describe, expect, it, vi } from 'vitest'
import type { AuthContextValue } from '@/features/auth/AuthContext'
import { AuthTestProvider, fakeAuth, fakeUser } from '@/test/authContext'
import { routes } from './router'

// Las rutas lazy del blog importan Firebase; en estos tests no debe inicializarse
vi.mock('@/lib/firebase', () => ({ auth: {}, db: {}, storage: {}, useEmulators: true }))

// La home lee de Firestore: aquí se simula un portfolio mínimo
vi.mock('@/features/portfolio/hooks/usePortfolio', async (importOriginal) => ({
  ...(await importOriginal<typeof import('@/features/portfolio/hooks/usePortfolio')>()),
  usePortfolio: () => ({
    status: 'ready',
    profile: {
      name: 'Mauro Serrano Hevia',
      headline: 'Programador',
      about: '',
      email: '',
      github: '',
      linkedin: '',
      location: '',
      photoUrl: '',
      cvFile: '',
      updatedAt: null,
      updatedBy: '',
    },
    lists: {
      experience: [],
      education: [],
      projects: [],
      skills: [],
      languages: [],
      socials: [],
      customSections: [],
    },
    settings: {
      hiddenSections: [],
      sectionOrder: [],
      defaultTheme: 'system',
      updatedAt: null,
      updatedBy: '',
    },
    texts: {},
    seo: { title: '', description: '', image: '', updatedAt: null, updatedBy: '' },
  }),
}))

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
    expect(
      await screen.findByRole('heading', { level: 1, name: 'Mauro Serrano Hevia' }),
    ).toBeInTheDocument()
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

describe('ruta /secreto', () => {
  it('sin sesión redirige a /login', async () => {
    renderAt('/secreto')
    expect(await screen.findByRole('heading', { level: 1, name: 'Acceder' })).toBeInTheDocument()
  })

  it('con sesión, la cabecera enlaza al blog secreto', async () => {
    renderAt('/', fakeAuth({ user: fakeUser(), role: 'member' }))
    expect(await screen.findByRole('link', { name: /Secreto/ })).toHaveAttribute('href', '/secreto')
  })

  it('sin sesión la cabecera no enseña el enlace', async () => {
    renderAt('/')
    await screen.findByRole('heading', { level: 1 })
    expect(screen.queryByRole('link', { name: /Secreto/ })).toBeNull()
  })
})
