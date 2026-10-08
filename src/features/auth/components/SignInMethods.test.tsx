import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import type { UserInfo } from 'firebase/auth'
import { describe, expect, it, vi } from 'vitest'
import { AuthTestProvider, fakeAuth, fakeUser } from '@/test/authContext'
import type { AuthContextValue } from '../AuthContext'
import { SignInMethods } from './SignInMethods'

const provider = (providerId: string) => ({ providerId }) as UserInfo

function renderWith(providers: string[], overrides: Partial<AuthContextValue> = {}) {
  const auth = fakeAuth({
    user: fakeUser({ providerData: providers.map(provider) }),
    ...overrides,
  })
  render(
    <AuthTestProvider value={auth}>
      <SignInMethods />
    </AuthTestProvider>,
  )
  return auth
}

describe('SignInMethods', () => {
  it('con solo Google: ofrece añadir contraseña y no deja quitar Google', async () => {
    const auth = renderWith(['google.com'])
    expect(screen.queryByRole('button', { name: 'Quitar' })).not.toBeInTheDocument()
    expect(screen.queryByRole('button', { name: 'Vincular Google' })).not.toBeInTheDocument()
    await userEvent.type(screen.getByLabelText('Nueva contraseña'), 'secreto123')
    await userEvent.type(screen.getByLabelText('Repite la contraseña'), 'secreto123')
    await userEvent.click(screen.getByRole('button', { name: 'Añadir contraseña' }))
    expect(auth.linkPassword).toHaveBeenCalledWith('secreto123')
    expect(await screen.findByText(/Contraseña añadida/)).toBeInTheDocument()
    // Ya con dos métodos se puede quitar uno y el formulario desaparece
    expect(screen.getAllByRole('button', { name: 'Quitar' })).toHaveLength(2)
    expect(screen.queryByLabelText('Nueva contraseña')).not.toBeInTheDocument()
  })

  it('no envía si las contraseñas no coinciden', async () => {
    const auth = renderWith(['google.com'])
    await userEvent.type(screen.getByLabelText('Nueva contraseña'), 'secreto123')
    await userEvent.type(screen.getByLabelText('Repite la contraseña'), 'otra-cosa')
    await userEvent.click(screen.getByRole('button', { name: 'Añadir contraseña' }))
    expect(auth.linkPassword).not.toHaveBeenCalled()
    expect(screen.getByRole('alert')).toHaveTextContent('no coinciden')
  })

  it('con solo contraseña: ofrece vincular Google', async () => {
    const auth = renderWith(['password'])
    expect(screen.queryByLabelText('Nueva contraseña')).not.toBeInTheDocument()
    await userEvent.click(screen.getByRole('button', { name: 'Vincular Google' }))
    expect(auth.linkGoogle).toHaveBeenCalled()
    expect(await screen.findByText(/Google vinculado/)).toBeInTheDocument()
  })

  it('con los dos: quitar uno pide confirmación', async () => {
    const unlinkMethod = vi.fn(() => Promise.resolve(['password' as const]))
    renderWith(['google.com', 'password'], { unlinkMethod })
    const confirm = vi.spyOn(window, 'confirm').mockReturnValueOnce(false).mockReturnValueOnce(true)
    const [quitGoogle] = screen.getAllByRole('button', { name: 'Quitar' })
    if (!quitGoogle) throw new Error('falta el botón')
    await userEvent.click(quitGoogle)
    expect(unlinkMethod).not.toHaveBeenCalled()
    await userEvent.click(quitGoogle)
    expect(unlinkMethod).toHaveBeenCalledWith('google.com')
    expect(await screen.findByText(/ya no sirve para entrar/)).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: 'Quitar' })).not.toBeInTheDocument()
    confirm.mockRestore()
  })
})
