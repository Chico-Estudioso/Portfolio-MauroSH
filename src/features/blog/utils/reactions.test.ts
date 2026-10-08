import { describe, expect, it } from 'vitest'
import type { Reaction } from '../types'
import { reactionId, summarize } from './reactions'

const reactions: Reaction[] = [
  { uid: 'ana', target: 'post', chip: '🔥' },
  { uid: 'luis', target: 'post', chip: '🔥' },
  { uid: 'eva', target: 'post', chip: '💜' },
  { uid: 'ana', target: 'c1', chip: '😂' },
]

describe('summarize', () => {
  it('cuenta las fichas de una cosa y marca la mía', () => {
    const s = summarize(reactions, 'post', 'ana')
    expect(s.counts['🔥']).toBe(2)
    expect(s.counts['💜']).toBe(1)
    expect(s.counts['🃏']).toBe(0)
    expect(s.total).toBe(3)
    expect(s.mine).toBe('🔥')
  })

  it('las de un comentario van aparte; sin reaccionar, mine es null', () => {
    expect(summarize(reactions, 'c1', 'luis')).toMatchObject({ total: 1, mine: null })
    expect(summarize(reactions, 'c2', 'ana').total).toBe(0)
  })
})

describe('reactionId', () => {
  it('uid para el post y uid_comentario para un comentario', () => {
    expect(reactionId('ana', 'post')).toBe('ana')
    expect(reactionId('ana', 'c1')).toBe('ana_c1')
  })
})
