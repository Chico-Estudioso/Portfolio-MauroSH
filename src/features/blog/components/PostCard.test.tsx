import { render, screen } from '@testing-library/react'
import { MemoryRouter } from 'react-router'
import { describe, expect, it } from 'vitest'
import { anime, makePost } from '../test/fixtures'
import { PostCard } from './PostCard'

function renderCard(ui: React.ReactNode) {
  return render(<MemoryRouter>{ui}</MemoryRouter>)
}

describe('PostCard', () => {
  it('enlaza al post y muestra categoría, extracto y tags', () => {
    renderCard(<PostCard post={makePost()} category={anime} />)
    expect(screen.getByRole('link', { name: 'Post de prueba' })).toHaveAttribute(
      'href',
      '/secreto/post-de-prueba',
    )
    expect(screen.getByRole('heading', { level: 3 })).toBeInTheDocument()
    expect(screen.getByText(/Anime/)).toBeInTheDocument()
    expect(screen.getByText('Un extracto')).toBeInTheDocument()
    expect(screen.getByText('#naruto')).toBeInTheDocument()
  })

  it('la carta destacada es un h2 y lleva la etiqueta', () => {
    renderCard(<PostCard post={makePost()} category={anime} featured />)
    expect(screen.getByRole('heading', { level: 2 })).toBeInTheDocument()
    expect(screen.getByText('La carta más reciente')).toBeInTheDocument()
  })

  it('marca los posts no publicados', () => {
    renderCard(<PostCard post={makePost({ status: 'pending' })} category={anime} />)
    expect(screen.getByText('Pendiente de revisión')).toBeInTheDocument()
  })

  it('la portada es decorativa (alt vacío)', () => {
    const { container } = renderCard(
      <PostCard post={makePost({ coverUrl: 'https://example.com/a.png' })} category={anime} />,
    )
    expect(container.querySelector('img')).toHaveAttribute('alt', '')
  })
})
