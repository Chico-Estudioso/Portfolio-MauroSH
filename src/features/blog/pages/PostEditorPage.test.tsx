import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter, Route, Routes } from 'react-router'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import type { AuthContextValue } from '@/features/auth/AuthContext'
import { AuthTestProvider, fakeAuth, fakeUser } from '@/test/authContext'
import type { Category } from '../types'
import { anime, makeCategory } from '../test/fixtures'
import { PostEditorPage } from './PostEditorPage'

const api = vi.hoisted(() => ({
  categories: [] as Category[],
  vip: false,
  createPost: vi.fn(() => Promise.resolve()),
  postExists: vi.fn(() => Promise.resolve(false)),
}))

vi.mock('@/lib/firebase', () => ({ auth: {}, db: {} }))
vi.mock('@/features/auth/api/members', async (importOriginal) => ({
  ...(await importOriginal<typeof import('@/features/auth/api/members')>()),
  subscribeMyMember: (uid: string, onData: (m: unknown) => void) => {
    onData({ uid, displayName: '', email: '', status: 'active', vip: api.vip, createdAt: null })
    return () => undefined
  },
}))
vi.mock('../api/categories', () => ({ listCategories: () => Promise.resolve(api.categories) }))
vi.mock('../api/posts', () => ({
  getPost: () => Promise.resolve(null),
  createPost: api.createPost,
  updatePost: vi.fn(),
  deletePost: vi.fn(),
  postExists: api.postExists,
}))
vi.mock('../api/covers', () => ({ uploadCover: vi.fn(), validateCover: () => null }))

function renderEditor(auth: AuthContextValue) {
  return render(
    <AuthTestProvider value={auth}>
      <MemoryRouter initialEntries={['/secreto/editor']}>
        <Routes>
          <Route path="/secreto/editor" element={<PostEditorPage />} />
          <Route path="/secreto/:slug" element={<p>Post guardado</p>} />
        </Routes>
      </MemoryRouter>
    </AuthTestProvider>,
  )
}

const admin = () =>
  fakeAuth({ user: fakeUser({ uid: 'mauro', displayName: 'Mauro' }), role: 'admin' })
const member = () => fakeAuth({ user: fakeUser({ uid: 'm1', displayName: 'Ana' }), role: 'member' })

const propuestas = makeCategory({
  id: 'propuestas',
  slug: 'propuestas',
  name: 'Propuestas',
  whoPosts: 'members',
})
const foro = makeCategory({
  id: 'foro',
  slug: 'foro',
  name: 'Foro',
  type: 'foro',
  whoPosts: 'members',
  review: false,
})
const vipSala = makeCategory({
  id: 'sala',
  slug: 'sala',
  name: 'Sala VIP',
  audience: 'vip',
  whoPosts: 'vip',
  review: false,
})

beforeEach(() => {
  api.categories = [anime]
  api.vip = false
  api.createPost.mockClear()
  api.postExists.mockResolvedValue(false)
})

describe('PostEditorPage', () => {
  it('un miembro sin ninguna categoría donde publicar no puede escribir', async () => {
    renderEditor(member())
    expect(await screen.findByRole('heading', { name: 'Sin acceso' })).toBeInTheDocument()
  })

  it('en una categoría con revisión, el miembro envía a revisión (pendiente)', async () => {
    api.categories = [anime, propuestas]
    renderEditor(member())
    expect(await screen.findByRole('heading', { name: 'Publicar' })).toBeInTheDocument()
    // Solo le salen las categorías donde puede publicar
    expect(screen.queryByRole('option', { name: /Anime/ })).toBeNull()
    expect(screen.getByLabelText('Estado')).toBeDisabled()
    expect(screen.queryByRole('button', { name: 'Subir archivo' })).toBeNull()

    await userEvent.type(screen.getByLabelText('Título'), 'Mi teoría')
    await userEvent.click(screen.getByRole('button', { name: 'Enviar a revisión' }))
    expect(api.createPost).toHaveBeenCalledWith(
      expect.objectContaining({ slug: 'mi-teoria', status: 'pending', categoryId: 'propuestas' }),
      { uid: 'm1', name: 'Ana' },
      propuestas,
    )
    // Un member no puede leer posts ajenos: no se comprueba antes, decide la regla
    expect(api.postExists).not.toHaveBeenCalled()
  })

  it('en un foro sin revisión, el miembro publica directamente', async () => {
    api.categories = [foro]
    renderEditor(member())
    await userEvent.type(await screen.findByLabelText('Título'), 'Hilo de Pokémon')
    await userEvent.click(screen.getByRole('button', { name: 'Publicar' }))
    expect(api.createPost).toHaveBeenCalledWith(
      expect.objectContaining({ status: 'published', categoryId: 'foro' }),
      { uid: 'm1', name: 'Ana' },
      foro,
    )
  })

  it('un no VIP no puede publicar en una categoría VIP; un VIP sí', async () => {
    api.categories = [vipSala]
    const first = renderEditor(member())
    expect(await screen.findByRole('heading', { name: 'Sin acceso' })).toBeInTheDocument()
    first.unmount()
    api.vip = true
    renderEditor(member())
    expect(await screen.findByRole('option', { name: /Sala VIP/ })).toBeInTheDocument()
  })

  it('el admin crea un post publicado, con slug automático y tags normalizados', async () => {
    renderEditor(admin())
    await userEvent.type(await screen.findByLabelText('Título'), '¡Señor Joker!')
    expect(screen.getByLabelText('Slug (URL)')).toHaveValue('senor-joker')
    await userEvent.selectOptions(screen.getByLabelText('Estado'), 'published')
    await userEvent.type(screen.getByLabelText(/Tags/), 'Anime, anime, Batman')
    await userEvent.click(screen.getByRole('button', { name: 'Guardar' }))
    expect(api.createPost).toHaveBeenCalledWith(
      expect.objectContaining({
        slug: 'senor-joker',
        status: 'published',
        tags: ['anime', 'batman'],
        categoryId: 'anime',
        coverUrl: null,
      }),
      { uid: 'mauro', name: 'Mauro' },
      anime,
    )
    expect(await screen.findByText('Post guardado')).toBeInTheDocument()
  })

  it('rechaza slugs reservados y repetidos', async () => {
    renderEditor(admin())
    await userEvent.type(await screen.findByLabelText('Título'), 'Editor')
    await userEvent.click(screen.getByRole('button', { name: 'Guardar' }))
    expect(screen.getByRole('alert')).toHaveTextContent('reservado')

    await userEvent.clear(screen.getByLabelText('Título'))
    await userEvent.type(screen.getByLabelText('Título'), 'Repetido')
    api.postExists.mockResolvedValue(true)
    await userEvent.click(screen.getByRole('button', { name: 'Guardar' }))
    expect(await screen.findByRole('alert')).toHaveTextContent('Ya existe')
    expect(api.createPost).not.toHaveBeenCalled()
  })

  it('rechaza una portada que no es http(s)', async () => {
    renderEditor(admin())
    await userEvent.type(await screen.findByLabelText('Título'), 'Con portada')
    await userEvent.type(screen.getByLabelText('URL de la imagen'), 'javascript:alert(1)')
    await userEvent.click(screen.getByRole('button', { name: 'Guardar' }))
    expect(screen.getByRole('alert')).toHaveTextContent('http')
    expect(api.createPost).not.toHaveBeenCalled()
  })
})
