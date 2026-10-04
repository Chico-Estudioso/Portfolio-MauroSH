import { render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter } from 'react-router'
import { describe, expect, it, vi } from 'vitest'
import type { AuthContextValue } from '@/features/auth/AuthContext'
import { AuthTestProvider, fakeAuth, fakeUser } from '@/test/authContext'
import { profile } from '../test/fixtures'
import { PortfolioPage } from './PortfolioPage'

const state = vi.hoisted(() => ({ includeHidden: [] as boolean[] }))

vi.mock('@/lib/firebase', () => ({ auth: {}, db: {} }))
vi.mock('@/lib/storage', () => ({ storage: {} }))
vi.mock('../hooks/usePortfolio', async () => {
  const f = await import('../test/fixtures')
  return {
    usePortfolio: (includeHidden: boolean) => {
      state.includeHidden.push(includeHidden)
      return {
        status: 'ready',
        profile: f.profile,
        lists: {
          experience: [f.experience('e1', 'Tester'), f.experience('e2', 'Puesto oculto', false)],
          education: [],
          projects: [],
          skills: [f.skill('s1', 'Python', 0), f.skill('s2', 'Cobol', 1, false)],
          languages: [],
        },
        settings: { hiddenSections: ['idiomas'], updatedAt: null, updatedBy: '' },
      }
    },
  }
})

function renderAs(auth: AuthContextValue) {
  return render(
    <AuthTestProvider value={auth}>
      <MemoryRouter>
        <PortfolioPage />
      </MemoryRouter>
    </AuthTestProvider>,
  )
}

describe('PortfolioPage', () => {
  it('muestra el perfil y oculta al público los elementos no visibles', () => {
    renderAs(fakeAuth())
    expect(screen.getByRole('heading', { level: 1, name: profile.name })).toBeInTheDocument()
    expect(screen.getByText('Tester')).toBeInTheDocument()
    expect(screen.queryByText('Puesto oculto')).toBeNull()
    expect(screen.getByText('Python')).toBeInTheDocument()
    expect(screen.queryByText('Cobol')).toBeNull()
  })

  it('un visitante o un member no ven el modo edición', () => {
    renderAs(fakeAuth({ user: fakeUser(), role: 'member' }))
    expect(screen.queryByRole('button', { name: /Modo edición/ })).toBeNull()
    expect(screen.queryByRole('button', { name: /Editar/ })).toBeNull()
  })

  it('el admin activa el modo edición y ve lápices y elementos ocultos', async () => {
    renderAs(fakeAuth({ user: fakeUser({ uid: 'mauro' }), role: 'admin' }))
    const toggle = await screen.findByRole('button', { name: /Modo edición: desactivado/ })
    await userEvent.click(toggle)
    expect(screen.getByRole('button', { name: /Modo edición: activado/ })).toHaveAttribute(
      'aria-pressed',
      'true',
    )
    expect(screen.getByRole('button', { name: /Editar experiencia/ })).toBeInTheDocument()
    // En modo edición se piden también los ocultos
    expect(state.includeHidden.at(-1)).toBe(true)
  })

  it('el lápiz abre el panel lateral de esa sección', async () => {
    renderAs(fakeAuth({ user: fakeUser({ uid: 'mauro' }), role: 'admin' }))
    await userEvent.click(await screen.findByRole('button', { name: /Modo edición/ }))
    await userEvent.click(screen.getByRole('button', { name: /Editar skills/ }))
    const panel = screen.getByRole('dialog', { name: 'Skills' })
    expect(within(panel).getByRole('list', { name: 'Skills' })).toBeInTheDocument()
    expect(within(panel).getByText('Cobol · Lenguajes')).toBeInTheDocument()
  })

  it('las secciones ocultas en ajustes no aparecen en el menú público', () => {
    renderAs(fakeAuth())
    const nav = screen.getByRole('navigation', { name: 'Secciones' })
    expect(within(nav).queryByText('Idiomas')).toBeNull()
    expect(within(nav).getByText('Experiencia')).toBeInTheDocument()
  })
})
