import { render, screen } from '@testing-library/react'
import { MemoryRouter, Route, Routes } from 'react-router'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { AuthTestProvider, fakeAuth, fakeUser } from '@/test/authContext'
import type { Member } from '../api/members'
import { RequireMember } from './RequireMember'

const state = vi.hoisted(() => ({ member: null as Member | null }))

vi.mock('@/lib/firebase', () => ({ auth: {}, db: {} }))
vi.mock('../api/members', async (importOriginal) => ({
  ...(await importOriginal<typeof import('../api/members')>()),
  ensureMember: vi.fn(() => Promise.resolve()),
  subscribeMyMember: (_uid: string, onData: (m: Member | null) => void) => {
    onData(state.member)
    return () => undefined
  },
}))

const member = (status: Member['status']): Member => ({
  uid: 'u1',
  displayName: 'Ana',
  email: 'ana@ejemplo.com',
  status,
  vip: false,
  createdAt: null,
})

function renderGuard(auth = fakeAuth({ user: fakeUser({ uid: 'u1' }), role: 'member' })) {
  return render(
    <AuthTestProvider value={auth}>
      <MemoryRouter initialEntries={['/secreto']}>
        <Routes>
          <Route path="/" element={<h1>Home</h1>} />
          <Route
            path="/secreto"
            element={
              <RequireMember>
                <h1>Blog</h1>
              </RequireMember>
            }
          />
        </Routes>
      </MemoryRouter>
    </AuthTestProvider>,
  )
}

describe('RequireMember', () => {
  beforeEach(() => {
    state.member = null
  })

  it('sin sesión manda a la home', () => {
    renderGuard(fakeAuth())
    expect(screen.getByRole('heading', { name: 'Home' })).toBeInTheDocument()
  })

  it('cuenta aprobada: entra al blog', () => {
    state.member = member('active')
    renderGuard()
    expect(screen.getByRole('heading', { name: 'Blog' })).toBeInTheDocument()
  })

  it('cuenta pendiente: aviso de aprobación, sin blog', () => {
    state.member = member('pending')
    renderGuard()
    expect(screen.getByRole('heading', { name: 'Acceso pendiente' })).toBeInTheDocument()
    expect(screen.queryByRole('heading', { name: 'Blog' })).toBeNull()
  })

  it('cuenta baneada: acceso denegado', () => {
    state.member = member('banned')
    renderGuard()
    expect(screen.getByRole('heading', { name: 'Acceso denegado' })).toBeInTheDocument()
  })

  it('el admin entra sin documento de miembro', () => {
    renderGuard(fakeAuth({ user: fakeUser({ uid: 'mauro' }), role: 'admin' }))
    expect(screen.getByRole('heading', { name: 'Blog' })).toBeInTheDocument()
  })
})
