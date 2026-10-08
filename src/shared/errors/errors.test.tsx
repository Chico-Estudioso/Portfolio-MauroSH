import { render, screen } from '@testing-library/react'
import { createMemoryRouter, RouterProvider } from 'react-router'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { RouteErrorPage } from '@/pages/RouteErrorPage'
import { QuietBoundary } from './QuietBoundary'
import { reloadOnStaleChunk } from './reloadOnStaleChunk'

function Boom(): never {
  throw new Error('puzzle roto')
}

afterEach(() => {
  vi.restoreAllMocks()
  sessionStorage.clear()
})

describe('QuietBoundary', () => {
  it('si lo de dentro falla, no pinta nada y el resto sigue', () => {
    vi.spyOn(console, 'error').mockImplementation(() => undefined)
    render(
      <>
        <p>Portfolio normal</p>
        <QuietBoundary>
          <Boom />
        </QuietBoundary>
      </>,
    )
    expect(screen.getByText('Portfolio normal')).toBeInTheDocument()
  })
})

describe('RouteErrorPage', () => {
  it('un error real no se disfraza de 404', async () => {
    vi.spyOn(console, 'error').mockImplementation(() => undefined)
    const router = createMemoryRouter(
      [{ path: '/', element: <Boom />, errorElement: <RouteErrorPage /> }],
      { initialEntries: ['/'] },
    )
    render(<RouterProvider router={router} />)
    expect(await screen.findByRole('heading', { name: 'Algo ha fallado' })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Recargar' })).toBeInTheDocument()
  })
})

describe('reloadOnStaleChunk', () => {
  it('recarga una vez al fallar un trozo y no entra en bucle', () => {
    const reload = vi.fn()
    vi.spyOn(window, 'location', 'get').mockReturnValue({ reload } as unknown as Location)
    reloadOnStaleChunk()
    window.dispatchEvent(new Event('vite:preloadError', { cancelable: true }))
    window.dispatchEvent(new Event('vite:preloadError', { cancelable: true }))
    expect(reload).toHaveBeenCalledTimes(1)
  })
})
