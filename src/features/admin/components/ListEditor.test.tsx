import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { AuthTestProvider, fakeAuth, fakeUser } from '@/test/authContext'
import { skill } from '@/features/portfolio/test/fixtures'
import { ListEditor } from './ListEditor'

const api = vi.hoisted(() => ({
  deleteItem: vi.fn(() => Promise.resolve()),
  saveItem: vi.fn(() => Promise.resolve('nuevo')),
  setItemVisible: vi.fn(() => Promise.resolve()),
  reorderItems: vi.fn(() => Promise.resolve()),
}))

vi.mock('@/lib/firebase', () => ({ auth: {}, db: {} }))
vi.mock('@/lib/storage', () => ({ storage: {} }))
vi.mock('@/features/portfolio/api/portfolio', () => api)

const items = [skill('s1', 'Python', 0), skill('s2', 'Java', 1, false)]

function renderEditor() {
  return render(
    <AuthTestProvider value={fakeAuth({ user: fakeUser({ uid: 'mauro' }), role: 'admin' })}>
      <ListEditor name="skills" items={items} />
    </AuthTestProvider>,
  )
}

beforeEach(() => {
  Object.values(api).forEach((fn) => {
    fn.mockClear()
  })
})

describe('ListEditor', () => {
  it('lista los elementos con su visibilidad', () => {
    renderEditor()
    expect(screen.getByRole('checkbox', { name: /Visible: Python/ })).toBeChecked()
    expect(screen.getByRole('checkbox', { name: /Visible: Java/ })).not.toBeChecked()
  })

  it('pide confirmación antes de borrar y respeta el «cancelar»', async () => {
    const confirm = vi.spyOn(window, 'confirm').mockReturnValue(false)
    renderEditor()
    await userEvent.click(screen.getByRole('button', { name: /Borrar «Python/ }))
    expect(confirm).toHaveBeenCalledWith(expect.stringContaining('Python'))
    expect(api.deleteItem).not.toHaveBeenCalled()

    confirm.mockReturnValue(true)
    await userEvent.click(screen.getByRole('button', { name: /Borrar «Python/ }))
    expect(api.deleteItem).toHaveBeenCalledWith('skills', 's1')
  })

  it('alterna visible/oculto', async () => {
    renderEditor()
    await userEvent.click(screen.getByRole('checkbox', { name: /Visible: Java/ }))
    expect(api.setItemVisible).toHaveBeenCalledWith('skills', items[1], true, 'mauro')
  })

  it('añade un elemento al final, visible, con validación', async () => {
    renderEditor()
    await userEvent.click(screen.getByRole('button', { name: 'Añadir skill' }))
    await userEvent.click(screen.getByRole('button', { name: 'Añadir' }))
    expect(screen.getByRole('alert')).toHaveTextContent('obligatorio')
    expect(api.saveItem).not.toHaveBeenCalled()

    await userEvent.type(screen.getByLabelText(/Nombre/), 'TypeScript')
    await userEvent.click(screen.getByRole('button', { name: 'Añadir' }))
    expect(api.saveItem).toHaveBeenCalledWith(
      'skills',
      null,
      { name: 'TypeScript', group: 'lenguajes', primary: true },
      { order: 2, visible: true },
      'mauro',
    )
  })

  it('edita un elemento conservando orden y visibilidad', async () => {
    renderEditor()
    await userEvent.click(screen.getByRole('button', { name: /Editar «Java/ }))
    expect(screen.getByText(/Última edición/)).toBeInTheDocument()
    const name = screen.getByLabelText(/Nombre/)
    await userEvent.clear(name)
    await userEvent.type(name, 'Kotlin')
    await userEvent.click(screen.getByRole('button', { name: 'Guardar' }))
    expect(api.saveItem).toHaveBeenCalledWith(
      'skills',
      's2',
      { name: 'Kotlin', group: 'lenguajes', primary: true },
      { order: 1, visible: false },
      'mauro',
    )
  })

  it('el asa de arrastre es accesible por teclado', () => {
    renderEditor()
    const handle = screen.getByRole('button', { name: 'Mover «Python · Lenguajes»' })
    expect(handle).toHaveAttribute('aria-roledescription', 'sortable')
  })
})
