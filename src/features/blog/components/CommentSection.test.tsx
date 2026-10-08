import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter } from 'react-router'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import type { AuthContextValue } from '@/features/auth/AuthContext'
import { AuthTestProvider, fakeAuth, fakeUser } from '@/test/authContext'
import { makeComment } from '../test/fixtures'
import type { Comment } from '../types'
import { CommentSection } from './CommentSection'

const api = vi.hoisted(() => ({
  comments: [] as Comment[],
  addComment: vi.fn(() => Promise.resolve()),
  deleteComment: vi.fn(() => Promise.resolve()),
}))

vi.mock('../api/comments', () => ({
  subscribeComments: (_slug: string, onData: (c: Comment[]) => void) => {
    onData(api.comments)
    return () => undefined
  },
  addComment: api.addComment,
  deleteComment: api.deleteComment,
}))

function renderAs(auth: AuthContextValue) {
  return render(
    <MemoryRouter>
      <AuthTestProvider value={auth}>
        <CommentSection slug="post" />
      </AuthTestProvider>
    </MemoryRouter>,
  )
}

beforeEach(() => {
  api.comments = [
    makeComment({ id: 'mio', authorId: 'member', authorName: 'Ana' }),
    makeComment({ id: 'ajeno', authorId: 'otro', authorName: 'Luis' }),
  ]
  api.addComment.mockClear()
  api.deleteComment.mockClear()
})

describe('CommentSection', () => {
  it('un member solo puede borrar su comentario', () => {
    renderAs(fakeAuth({ user: fakeUser({ uid: 'member' }), role: 'member' }))
    expect(screen.getAllByRole('button', { name: /Borrar/ })).toHaveLength(1)
    expect(screen.getByRole('button', { name: 'Borrar comentario de Ana' })).toBeInTheDocument()
  })

  it('el admin puede borrar todos', () => {
    renderAs(fakeAuth({ user: fakeUser({ uid: 'mauro' }), role: 'admin' }))
    expect(screen.getAllByRole('button', { name: /Borrar/ })).toHaveLength(2)
  })

  it('nadie ve un botón de editar', () => {
    renderAs(fakeAuth({ user: fakeUser({ uid: 'mauro' }), role: 'admin' }))
    expect(screen.queryByRole('button', { name: /Editar/ })).toBeNull()
  })

  it('borra tras confirmar', async () => {
    vi.spyOn(window, 'confirm').mockReturnValue(true)
    renderAs(fakeAuth({ user: fakeUser({ uid: 'member' }), role: 'member' }))
    await userEvent.click(screen.getByRole('button', { name: 'Borrar comentario de Ana' }))
    expect(api.deleteComment).toHaveBeenCalledWith('post', 'mio')
  })

  it('no borra si se cancela la confirmación', async () => {
    vi.spyOn(window, 'confirm').mockReturnValue(false)
    renderAs(fakeAuth({ user: fakeUser({ uid: 'member' }), role: 'member' }))
    await userEvent.click(screen.getByRole('button', { name: 'Borrar comentario de Ana' }))
    expect(api.deleteComment).not.toHaveBeenCalled()
  })

  it('publica un comentario con el nombre visible, nunca el email', async () => {
    renderAs(
      fakeAuth({
        user: fakeUser({ uid: 'member', email: 'ana@example.com', displayName: null }),
        role: 'member',
      }),
    )
    await userEvent.type(screen.getByLabelText('Tu comentario'), '  Hola mesa  ')
    await userEvent.click(screen.getByRole('button', { name: 'Comentar' }))
    expect(api.addComment).toHaveBeenCalledWith(
      'post',
      { uid: 'member', name: 'Miembro anónimo' },
      'Hola mesa',
    )
  })

  it('no deja enviar un comentario vacío', () => {
    renderAs(fakeAuth({ user: fakeUser({ uid: 'member' }), role: 'member' }))
    expect(screen.getByRole('button', { name: 'Comentar' })).toBeDisabled()
  })
})
