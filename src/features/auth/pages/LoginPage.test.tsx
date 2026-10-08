import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { FirebaseError } from 'firebase/app'
import { MemoryRouter } from 'react-router'
import { describe, expect, it, vi } from 'vitest'
import type { AuthContextValue } from '../AuthContext'
import { AuthTestProvider, fakeAuth, fakeUser } from '@/test/authContext'
import { LoginPage } from './LoginPage'

function renderLogin(auth: AuthContextValue, allowRegister = false) {
  return render(
    <AuthTestProvider value={auth}>
      <MemoryRouter>
        <LoginPage allowRegister={allowRegister} />
      </MemoryRouter>
    </AuthTestProvider>,
  )
}

describe('LoginPage', () => {
  it('entra con email y contraseña', async () => {
    const auth = fakeAuth()
    renderLogin(auth)
    await userEvent.type(screen.getByLabelText('Email'), 'mauro@example.com')
    await userEvent.type(screen.getByLabelText('Contraseña'), 'secreto123')
    await userEvent.click(screen.getByRole('button', { name: 'Entrar' }))
    expect(auth.signInWithEmail).toHaveBeenCalledWith('mauro@example.com', 'secreto123')
  })

  it('en /login no se ofrece crear cuenta (solo tras la puerta secreta)', () => {
    renderLogin(fakeAuth())
    expect(screen.queryByRole('button', { name: /Crea una/ })).toBeNull()
  })

  it('crea cuenta en modo registro', async () => {
    const auth = fakeAuth()
    renderLogin(auth, true)
    await userEvent.click(screen.getByRole('button', { name: /Crea una/ }))
    await userEvent.type(screen.getByLabelText('Nombre (opcional)'), 'Nuevo')
    await userEvent.type(screen.getByLabelText('Email'), 'nuevo@example.com')
    await userEvent.type(screen.getByLabelText('Contraseña'), 'secreto123')
    await userEvent.click(screen.getByRole('button', { name: 'Crear cuenta' }))
    expect(auth.registerWithEmail).toHaveBeenCalledWith('nuevo@example.com', 'secreto123', 'Nuevo')
  })

  it('entra con Google', async () => {
    const auth = fakeAuth()
    renderLogin(auth)
    await userEvent.click(screen.getByRole('button', { name: 'Continuar con Google' }))
    expect(auth.signInWithGoogle).toHaveBeenCalled()
  })

  it('muestra el error traducido', async () => {
    const auth = fakeAuth({
      signInWithEmail: vi.fn(() =>
        Promise.reject(new FirebaseError('auth/invalid-credential', 'x')),
      ),
    })
    renderLogin(auth)
    await userEvent.type(screen.getByLabelText('Email'), 'a@b.com')
    await userEvent.type(screen.getByLabelText('Contraseña'), 'malmalmal')
    await userEvent.click(screen.getByRole('button', { name: 'Entrar' }))
    expect(await screen.findByRole('alert')).toHaveTextContent('Email o contraseña incorrectos.')
  })

  it('con sesión muestra la cuenta, el rol y permite salir', async () => {
    const auth = fakeAuth({ user: fakeUser({ email: 'mauro@example.com' }), role: 'admin' })
    renderLogin(auth)
    expect(screen.getByText(/Has entrado como/)).toHaveTextContent('mauro@example.com')
    expect(screen.getByText('Rol: Administrador')).toBeInTheDocument()
    await userEvent.click(screen.getByRole('button', { name: 'Cerrar sesión' }))
    expect(auth.signOut).toHaveBeenCalled()
  })
})
