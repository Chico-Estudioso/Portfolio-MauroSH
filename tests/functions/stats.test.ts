import { describe, expect, it } from 'vitest'
import { changeOf, merge, postDeltas, reactionDeltas } from '../../functions/src/stats.ts'

const post = (status: string, kind = 'post', authorId = 'ana') => ({ status, kind, authorId })

describe('postDeltas', () => {
  it('solo cuenta lo publicado, según su clase', () => {
    expect(postDeltas(undefined, post('published'))).toEqual([
      { uid: 'ana', field: 'posts', by: 1 },
    ])
    expect(postDeltas(undefined, post('pending', 'thread'))).toEqual([])
    expect(postDeltas(undefined, post('draft'))).toEqual([])
  })

  it('aprobar una propuesta suma; despublicar o borrar resta', () => {
    expect(postDeltas(post('pending', 'review'), post('published', 'review'))).toEqual([
      { uid: 'ana', field: 'reviews', by: 1 },
    ])
    expect(postDeltas(post('published', 'thread'), post('draft', 'thread'))).toEqual([
      { uid: 'ana', field: 'threads', by: -1 },
    ])
    expect(postDeltas(post('published'), undefined)).toEqual([
      { uid: 'ana', field: 'posts', by: -1 },
    ])
  })

  it('editar sin cambiar nada no mueve las cuentas; cambiar de clase sí', () => {
    expect(postDeltas(post('published'), post('published'))).toEqual([])
    expect(postDeltas(post('published', 'post'), post('published', 'review'))).toEqual([
      { uid: 'ana', field: 'posts', by: -1 },
      { uid: 'ana', field: 'reviews', by: 1 },
    ])
  })

  it('ignora datos raros', () => {
    expect(postDeltas(undefined, { status: 'published' })).toEqual([])
    expect(postDeltas(undefined, post('published', 'otra'))).toEqual([])
  })
})

describe('reactionDeltas', () => {
  it('dar una ficha suma al que la da y al autor', () => {
    expect(reactionDeltas('created', 'ana', 'luis')).toEqual([
      { uid: 'ana', field: 'reactionsGiven', by: 1 },
      { uid: 'luis', field: 'reactionsReceived', by: 1 },
    ])
  })

  it('reaccionarse a uno mismo no da fichas recibidas', () => {
    expect(reactionDeltas('created', 'ana', 'ana')).toEqual([
      { uid: 'ana', field: 'reactionsGiven', by: 1 },
    ])
  })

  it('quitarla resta; cambiar de ficha no cuenta', () => {
    expect(reactionDeltas('deleted', 'ana', 'luis').map((d) => d.by)).toEqual([-1, -1])
    expect(reactionDeltas('updated', 'ana', 'luis')).toEqual([])
  })
})

describe('utilidades', () => {
  it('merge junta y quita lo que se anula', () => {
    expect(
      merge([
        { uid: 'a', field: 'posts', by: 1 },
        { uid: 'a', field: 'posts', by: -1 },
        { uid: 'a', field: 'comments', by: 2 },
      ]),
    ).toEqual([{ uid: 'a', field: 'comments', by: 2 }])
  })

  it('changeOf', () => {
    expect(changeOf(false, true)).toBe('created')
    expect(changeOf(true, false)).toBe('deleted')
    expect(changeOf(true, true)).toBe('updated')
  })
})
