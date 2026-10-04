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
vi.mock('../hooks/usePortfolio', async (importOriginal) => {
  const f = await import('../test/fixtures')
  return {
    ...(await importOriginal<typeof import('../hooks/usePortfolio')>()),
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
          socials: [],
          customSections: [
            {
              id: 'charlas',
              title: 'Charlas',
              body: 'Hablé en una **meetup**.',
              order: 0,
              visible: true,
              updatedAt: null,
              updatedBy: '',
            },
            {
              id: 'borrador',
              title: 'Sección borrador',
              body: '',
              order: 1,
              visible: false,
              updatedAt: null,
              updatedBy: '',
            },
          ],
        },
        settings: {
          hiddenSections: ['idiomas'],
          sectionOrder: ['custom:charlas', 'experiencia'],
          defaultTheme: 'system',
          updatedAt: null,
          updatedBy: '',
        },
        texts: { section_experiencia: 'Trayectoria' },
        seo: { title: '', description: '', image: '', updatedAt: null, updatedBy: '' },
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
    expect(screen.getByRole('button', { name: /Editar trayectoria/i })).toBeInTheDocument()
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
    expect(within(nav).getByText('Trayectoria')).toBeInTheDocument()
  })

  it('usa los textos editados y el orden guardado, con las secciones propias', () => {
    renderAs(fakeAuth())
    const nav = screen.getByRole('navigation', { name: 'Secciones' })
    const labels = within(nav)
      .getAllByRole('link')
      .map((a) => a.textContent)
    expect(labels.slice(0, 2)).toEqual(['Charlas', 'Trayectoria'])
    expect(labels).not.toContain('Sección borrador')
    expect(screen.getByRole('heading', { level: 2, name: 'Trayectoria' })).toBeInTheDocument()
  })

  it('el admin ve los botones para editar textos, redes, secciones propias y SEO', async () => {
    renderAs(fakeAuth({ user: fakeUser({ uid: 'mauro' }), role: 'admin' }))
    await userEvent.click(await screen.findByRole('button', { name: /Modo edición/ }))
    const toolbar = screen.getByRole('region', { name: 'Herramientas de edición' })
    for (const name of ['Textos', 'Redes', 'Secciones propias', 'SEO']) {
      expect(within(toolbar).getByRole('button', { name })).toBeInTheDocument()
    }
    await userEvent.click(within(toolbar).getByRole('button', { name: 'Secciones' }))
    const panel = screen.getByRole('dialog', { name: 'Secciones y tema' })
    expect(within(panel).getByRole('checkbox', { name: 'Visible: Charlas · propia' })).toBeChecked()
    expect(within(panel).getByRole('checkbox', { name: 'Visible: Idiomas' })).not.toBeChecked()
  })
})
