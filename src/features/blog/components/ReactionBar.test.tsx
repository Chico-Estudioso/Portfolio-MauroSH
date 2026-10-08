import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'
import { summarize } from '../utils/reactions'
import { ReactionBar } from './ReactionBar'

const summary = summarize(
  [
    { uid: 'ana', target: 'post', chip: '🔥' },
    { uid: 'luis', target: 'post', chip: '🔥' },
  ],
  'post',
  'ana',
)

describe('ReactionBar', () => {
  it('muestra cada ficha con su cuenta y marca la mía', () => {
    render(<ReactionBar summary={summary} onReact={vi.fn()} label="este post" />)
    expect(screen.getByRole('group', { name: 'Reacciones a este post' })).toBeInTheDocument()
    const fire = screen.getByRole('button', { name: 'Fuego: 2 (la tuya)' })
    expect(fire).toHaveAttribute('aria-pressed', 'true')
    expect(screen.getByRole('button', { name: 'Comodín: 0' })).toHaveAttribute(
      'aria-pressed',
      'false',
    )
  })

  it('al pulsar avisa con la ficha elegida', async () => {
    const onReact = vi.fn()
    render(<ReactionBar summary={summary} onReact={onReact} label="este post" />)
    await userEvent.click(screen.getByRole('button', { name: 'Me encanta: 0' }))
    expect(onReact).toHaveBeenCalledWith('💜')
  })
})
