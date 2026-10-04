import { render, screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { Markdown } from './Markdown'

describe('Markdown', () => {
  it('renderiza markdown con GFM', () => {
    render(<Markdown>{'## Título\n\n- [x] hecho\n\n| a | b |\n|---|---|\n| 1 | 2 |'}</Markdown>)
    expect(screen.getByRole('heading', { level: 2, name: 'Título' })).toBeInTheDocument()
    expect(screen.getByRole('checkbox')).toBeChecked()
    expect(screen.getByRole('table')).toBeInTheDocument()
  })

  it('no renderiza HTML crudo', () => {
    const { container } = render(<Markdown>{'<script>alert(1)</script><b>negrita</b>'}</Markdown>)
    expect(container.querySelector('script')).toBeNull()
    expect(container.querySelector('b')).toBeNull()
  })

  it('los enlaces externos abren en pestaña nueva de forma segura', () => {
    render(<Markdown>{'[fuera](https://example.com) y [dentro](/secreto)'}</Markdown>)
    const fuera = screen.getByRole('link', { name: 'fuera' })
    expect(fuera).toHaveAttribute('target', '_blank')
    expect(fuera).toHaveAttribute('rel', 'noopener noreferrer')
    expect(screen.getByRole('link', { name: 'dentro' })).not.toHaveAttribute('target')
  })

  it('neutraliza enlaces javascript:', () => {
    render(<Markdown>{'[malo](javascript:alert(1))'}</Markdown>)
    expect(screen.getByText('malo').closest('a')?.getAttribute('href') ?? '').not.toMatch(
      /^javascript:/,
    )
  })
})
