import { render, screen } from '@testing-library/react'
import { MemoryRouter } from 'react-router'
import { afterEach, describe, expect, it } from 'vitest'
import { AuthTestProvider, fakeAuth, fakeUser } from '@/test/authContext'
import { BlogLayout } from './BlogLayout'

function renderLayout() {
  return render(
    <AuthTestProvider value={fakeAuth({ user: fakeUser(), role: 'member' })}>
      <MemoryRouter>
        <BlogLayout />
      </MemoryRouter>
    </AuthTestProvider>,
  )
}

const banner = () => screen.getByText('Acceso concedido').closest('.blog__banner')

describe('BlogLayout', () => {
  afterEach(() => {
    sessionStorage.clear()
    delete document.documentElement.dataset.theme
  })

  it('pone el tema joker y lo quita al salir', () => {
    const { unmount } = renderLayout()
    expect(document.documentElement.dataset.theme).toBe('joker')
    unmount()
    expect(document.documentElement.dataset.theme).toBeUndefined()
  })

  it('la animación de «desbloqueado» solo sale la primera vez de la sesión', () => {
    const first = renderLayout()
    expect(banner()).toHaveClass('blog__banner--unlock')
    first.unmount()
    renderLayout()
    expect(banner()).not.toHaveClass('blog__banner--unlock')
  })

  it('los dibujos pixel son decorativos', () => {
    const { container } = renderLayout()
    for (const svg of container.querySelectorAll('svg.pixel-art')) {
      expect(svg).toHaveAttribute('aria-hidden', 'true')
    }
    expect(container.querySelector('.joker-card')).toHaveAttribute('aria-hidden', 'true')
  })
})
